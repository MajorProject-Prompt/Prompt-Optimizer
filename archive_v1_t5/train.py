import os
import torch
from datasets import Dataset
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, TrainingArguments, Trainer
from peft import get_peft_model, LoraConfig, TaskType

def train_optimizer():
    model_name = "t5-small"
    output_dir = "./optimizer_lora"
    
    # Load the synthetic optimized dataset generated from the agentlans data
    from datasets import load_dataset
    import os
    
    dataset_file = "Datasets/prompt1000.jsonl"
    if os.path.exists(dataset_file):
        dataset = load_dataset("json", data_files=dataset_file)["train"]
        print(f"Loaded {len(dataset)} examples from {dataset_file}")
    else:
        print(f"Warning: {dataset_file} not found. Please run prepare_data.py first.")
        # Fallback dummy dataset
        data = {
            "raw_prompt": ["how to cook an egg?"],
            "optimized_prompt": ["Explain step-by-step how to cook a perfectly boiled egg, including time and temperature."]
        }
        dataset = Dataset.from_dict(data)
    
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
    
    # Configure LoRA (Low-Rank Adaptation)
    peft_config = LoraConfig(
        task_type=TaskType.SEQ_2_SEQ_LM, 
        inference_mode=False, 
        r=8, 
        lora_alpha=32, 
        lora_dropout=0.1
    )
    
    model = get_peft_model(model, peft_config)
    model.print_trainable_parameters()
    
    def preprocess_function(examples):
        inputs = ["optimize prompt: " + ex for ex in examples["raw_prompt"]]
        targets = examples["optimized_prompt"]
        
        model_inputs = tokenizer(inputs, max_length=128, truncation=True, padding="max_length")
        labels = tokenizer(targets, max_length=128, truncation=True, padding="max_length")
        
        model_inputs["labels"] = labels["input_ids"]
        return model_inputs

    tokenized_datasets = dataset.map(preprocess_function, batched=True)
    
    training_args = TrainingArguments(
        output_dir=output_dir,
        learning_rate=1e-3,
        per_device_train_batch_size=2,
        num_train_epochs=3,
        weight_decay=0.01,
        save_strategy="epoch",
        logging_steps=1,
    )
    
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_datasets,
    )
    
    trainer.train()
    
    # Save the fine-tuned adapter and tokenizer
    model.save_pretrained(output_dir)
    tokenizer.save_pretrained(output_dir)
    print(f"Model saved to {output_dir}")

if __name__ == "__main__":
    train_optimizer()
