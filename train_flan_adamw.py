import os
import sys
import time
import json
import torch
from torch.utils.data import DataLoader
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

class PromptDataset(torch.utils.data.Dataset):
    def __init__(self, file_path, tokenizer, max_length=256):
        self.inputs = []
        self.labels = []
        print(f"Reading dataset lines from {file_path} ...", flush=True)
        with open(file_path, 'r', encoding='utf-8') as f:
            for line in f:
                if not line.strip():
                    continue
                data = json.loads(line)
                self.inputs.append("Optimize this prompt by anticipating follow-up questions:\n" + data["raw_prompt"])
                self.labels.append(data["optimized_prompt"])
        
        print(f"Tokenizing {len(self.inputs)} pairs into memory ...", flush=True)
        self.encodings = tokenizer(self.inputs, padding='max_length', truncation=True, max_length=max_length)
        self.target_encodings = tokenizer(self.labels, padding='max_length', truncation=True, max_length=max_length)
        print("Tokenization complete.", flush=True)

    def __len__(self):
        return len(self.inputs)

    def __getitem__(self, idx):
        item = {key: torch.tensor(val[idx]) for key, val in self.encodings.items()}
        item['labels'] = torch.tensor(self.target_encodings['input_ids'][idx])
        return item

def train():
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA is not available! Training Flan-T5 on AdamW requires an NVIDIA GPU.")

    device = torch.device("cuda")
    gpu_name = torch.cuda.get_device_name(0)
    print(f"==> Target Device: {gpu_name}", flush=True)
    print(f"==> bfloat16 Hardware Support: {torch.cuda.is_bf16_supported()}", flush=True)

    model_name = "google/flan-t5-base"
    output_dir = "./optimizer_flan_adamw"
    dataset_file = "Datasets/agentlans_optimized_pairs.jsonl"
    log_file = "train_flan_adamw.txt"

    if not os.path.exists(dataset_file):
        raise FileNotFoundError(f"Dataset not found at {dataset_file}")

    os.makedirs(output_dir, exist_ok=True)

    print(f"Loading tokenizer: {model_name} ...", flush=True)
    tokenizer = AutoTokenizer.from_pretrained(model_name)

    dataset = PromptDataset(dataset_file, tokenizer)

    batch_size = 4
    gradient_accumulation_steps = 2  # Effective batch size = 8
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True, pin_memory=True)

    print(f"Loading model: {model_name} onto {device} ...", flush=True)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_name).to(device)
    model.train()

    # AdamW Optimizer
    learning_rate = 5e-5
    weight_decay = 0.01
    optimizer = torch.optim.AdamW(model.parameters(), lr=learning_rate, weight_decay=weight_decay, eps=1e-8)

    epochs = 3
    total_steps = len(dataloader)
    print(f"\n=======================================================", flush=True)
    print(f"Starting Training: Flan-T5 Base on AdamW (GPU Native)", flush=True)
    print(f"Epochs: {epochs} | Steps/Epoch: {total_steps} | Batch Size: {batch_size} (Effective: {batch_size * gradient_accumulation_steps})", flush=True)
    print(f"Optimizer: AdamW (lr={learning_rate}, weight_decay={weight_decay})", flush=True)
    print(f"Precision: bfloat16 mixed-precision (zero NaN risk)", flush=True)
    print(f"=======================================================\n", flush=True)

    torch.cuda.empty_cache()
    training_start = time.time()

    with open(log_file, "a", encoding="utf-8") as log_f:
        log_f.write(f"--- Training Started: {time.ctime()} ---\n")
        log_f.write(f"GPU: {gpu_name} | Effective Batch: {batch_size * gradient_accumulation_steps} | LR: {learning_rate}\n\n")

        for epoch in range(epochs):
            epoch_start = time.time()
            total_loss = 0.0
            optimizer.zero_grad()

            for step, batch in enumerate(dataloader):
                step_start = time.time()
                input_ids = batch['input_ids'].to(device, non_blocking=True)
                attention_mask = batch['attention_mask'].to(device, non_blocking=True)
                labels = batch['labels'].to(device, non_blocking=True)

                with torch.amp.autocast("cuda", dtype=torch.bfloat16):
                    outputs = model(input_ids=input_ids, attention_mask=attention_mask, labels=labels)
                    loss = outputs.loss / gradient_accumulation_steps

                loss.backward()

                if (step + 1) % gradient_accumulation_steps == 0 or (step + 1) == total_steps:
                    torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
                    optimizer.step()
                    optimizer.zero_grad()

                step_loss = loss.item() * gradient_accumulation_steps
                total_loss += step_loss

                if step % 20 == 0 or (step + 1) == total_steps:
                    pct = ((step + 1) / total_steps) * 100
                    avg_loss = total_loss / (step + 1)
                    elapsed = time.time() - epoch_start
                    eta = (elapsed / (step + 1)) * (total_steps - (step + 1))
                    
                    msg = (f"Epoch {epoch+1}/{epochs} | Step {step+1}/{total_steps} ({pct:.1f}%) | "
                           f"Loss: {step_loss:.4f} | Avg Loss: {avg_loss:.4f} | ETA: {eta/60:.1f}m")
                    print(msg, flush=True)
                    log_f.write(msg + "\n")
                    log_f.flush()

            epoch_elapsed = time.time() - epoch_start
            epoch_avg_loss = total_loss / total_steps
            epoch_summary = (f"\n>>> Epoch {epoch+1} Completed in {epoch_elapsed/60:.1f} mins | "
                             f"Average Loss: {epoch_avg_loss:.4f}\n")
            print(epoch_summary, flush=True)
            log_f.write(epoch_summary + "\n")
            log_f.flush()

            # Save epoch checkpoint
            ckpt_dir = os.path.join(output_dir, f"checkpoint-epoch-{epoch+1}")
            os.makedirs(ckpt_dir, exist_ok=True)
            model.save_pretrained(ckpt_dir)
            tokenizer.save_pretrained(ckpt_dir)
            print(f"Checkpoint saved to {ckpt_dir}\n", flush=True)

    # Save final model
    print(f"\nTraining Complete! Total time: {(time.time() - training_start)/60:.1f} mins", flush=True)
    model.save_pretrained(output_dir)
    tokenizer.save_pretrained(output_dir)
    print(f"Final Flan-T5 AdamW model successfully saved to: {output_dir}", flush=True)

if __name__ == "__main__":
    train()
