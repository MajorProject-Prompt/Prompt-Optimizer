import os
import torch
from datasets import load_dataset, Dataset
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, TrainingArguments, Trainer

def train_optimizer_adafactor():
    model_name = "t5-small"
    output_dir = "./optimizer_full_adafactor_2"
    
    dataset_file = "Datasets/agentlans_optimized_pairs.jsonl"
    if os.path.exists(dataset_file):
        dataset = load_dataset("json", data_files=dataset_file)["train"]
        print(f"Loaded {len(dataset)} examples from {dataset_file}")
    else:
        print(f"Warning: {dataset_file} not found. Please ensure you have generated your dataset.")
        return
    
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
    
    # NO LoRA Configuration here. We are fine-tuning the entire model!
    
    def preprocess_function(examples):
        inputs = ["optimize prompt: " + ex for ex in examples["raw_prompt"]]
        targets = examples["optimized_prompt"]
        
        model_inputs = tokenizer(inputs, max_length=128, truncation=True, padding="max_length")
        labels = tokenizer(targets, max_length=128, truncation=True, padding="max_length")
        
        model_inputs["labels"] = labels["input_ids"]
        return model_inputs

    tokenized_datasets = dataset.map(preprocess_function, batched=True)
    
    # Training Arguments specifically configured for Full Fine-Tuning using Adafactor
    training_args = TrainingArguments(
        output_dir=output_dir,
        learning_rate=1e-3, # Adafactor often uses a slightly higher learning rate (1e-3 is common for T5)
        per_device_train_batch_size=2,
        num_train_epochs=3,
        weight_decay=0.01,
        save_strategy="epoch",
        logging_steps=1,
        optim="adafactor" # Explicitly using the Adafactor optimizer for memory efficiency
    )
    
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_datasets,
    )
    
    trainer.train()
    
    # Save the fully fine-tuned model and tokenizer
    model.save_pretrained(output_dir)
    tokenizer.save_pretrained(output_dir)
    print(f"Full model (Adafactor) saved to {output_dir}")

if __name__ == "__main__":
    train_optimizer_adafactor()
