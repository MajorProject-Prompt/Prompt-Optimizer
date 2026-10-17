import torch
import json
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
import time
import os

def setup_model(model_path):
    tokenizer = AutoTokenizer.from_pretrained("t5-small", use_fast=False)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_path)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model.to(device)
    model.eval()
    return model, tokenizer, device

def generate_optimized_prompt(model, tokenizer, device, raw_prompt):
    input_text = "optimize prompt: " + raw_prompt
    inputs = tokenizer(input_text, return_tensors="pt", max_length=512, truncation=True).to(device)
    original_token_count = inputs["input_ids"].shape[1]
    
    start_time = time.time()
    with torch.no_grad():
        outputs = model.generate(**inputs, max_new_tokens=256)
    end_time = time.time()
    
    optimized_prompt = tokenizer.decode(outputs[0], skip_special_tokens=True)
    compressed_token_count = len(tokenizer.encode(optimized_prompt))
    
    latency = (end_time - start_time) * 1000
    
    return optimized_prompt, original_token_count, compressed_token_count, latency

def evaluate_models_on_dataset():
    test_file = "Datasets/test.jsonl"
    max_samples = 14000  # Limit to 25 to prevent it from taking hours
    
    if not os.path.exists(test_file):
        print(f"Error: {test_file} not found!")
        return

    print("Loading test prompts...")
    prompts = []
    with open(test_file, 'r', encoding='utf-8') as f:
        for i, line in enumerate(f):
            if i >= max_samples:
                break
            data = json.loads(line)
            prompts.append(data["raw_prompt"])
            
    print(f"Loaded {len(prompts)} prompts for evaluation.\n")
    
    print("Loading AdamW Model into memory...")
    adamw_model, adamw_tok, device = setup_model("./archive_v1_t5/optimizer_full")
    
    print("Loading Adafactor Model into memory...")
    ada_model, ada_tok, _ = setup_model("./archive_v1_t5/optimizer_full_adafactor")
    
    print(f"\nBoth models loaded successfully on {device.upper()}!")
    print(f"--- Starting Bulk Evaluation ({len(prompts)} samples) ---\n")
    
    import csv
    
    adamw_orig_toks = 0
    adamw_comp_toks = 0
    ada_orig_toks = 0
    ada_comp_toks = 0
    
    results_file = "test_results.csv"
    print(f"--- Starting Bulk Evaluation ({len(prompts)} samples) ---")
    print(f"Results will be saved to {results_file}\n")
    
    with open(results_file, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        # Write CSV Header
        writer.writerow([
            "Raw Prompt", "Original Tokens", 
            "AdamW Optimized", "AdamW Tokens", "AdamW Reduction %", 
            "Adafactor Optimized", "Adafactor Tokens", "Adafactor Reduction %"
        ])

        for i, raw_prompt in enumerate(prompts):
            display_prompt = raw_prompt[:80] + "..." if len(raw_prompt) > 80 else raw_prompt
            print(f"[{i+1}/{len(prompts)}] Testing: {display_prompt}")
            
            # Test AdamW
            adamw_opt, orig_tok, adamw_comp, _ = generate_optimized_prompt(adamw_model, adamw_tok, device, raw_prompt)
            adamw_orig_toks += orig_tok
            adamw_comp_toks += adamw_comp
            adamw_ratio = (1 - (adamw_comp / orig_tok)) * 100 if orig_tok > 0 else 0
            
            # Test Adafactor
            ada_opt, _, ada_comp, _ = generate_optimized_prompt(ada_model, ada_tok, device, raw_prompt)
            ada_orig_toks += orig_tok
            ada_comp_toks += ada_comp
            ada_ratio = (1 - (ada_comp / orig_tok)) * 100 if orig_tok > 0 else 0
            
            # Save to CSV
            writer.writerow([
                raw_prompt, orig_tok,
                adamw_opt, adamw_comp, f"{adamw_ratio:.1f}%",
                ada_opt, ada_comp, f"{ada_ratio:.1f}%"
            ])

    adamw_ratio = (1 - (adamw_comp_toks / adamw_orig_toks)) * 100
    ada_ratio = (1 - (ada_comp_toks / ada_orig_toks)) * 100

    print("\n" + "="*50)
    print("FINAL AGGREGATE RESULTS")
    print("="*50)
    print(f"Total Original Tokens Evaluated: {adamw_orig_toks}\n")
    
    print(f"ADAMW OPTIMIZER:")
    print(f"   Final Tokens: {adamw_comp_toks}")
    print(f"   Aggregate Reduction: {adamw_ratio:.2f}%")
    
    print(f"\nADAFACTOR OPTIMIZER:")
    print(f"   Final Tokens: {ada_comp_toks}")
    print(f"   Aggregate Reduction: {ada_ratio:.2f}%")
    print("="*50)

def interactive_mode():
    print("Loading AdamW Model into memory for interactive testing...")
    model, tokenizer, device = setup_model("./archive_v1_t5/optimizer_full")
    print(f"Model loaded successfully on {device.upper()}!\n")
    
    print("--- Interactive Testing Phase ---")
    print("Type 'exit' or 'quit' to stop.\n")
    
    while True:
        raw_prompt = input("\nEnter your prompt to compress (or 'exit'): ")
        
        if raw_prompt.lower() in ['exit', 'quit']:
            break
            
        if not raw_prompt.strip():
            continue
            
        optimized_prompt, orig_tok, comp_tok, latency = generate_optimized_prompt(model, tokenizer, device, raw_prompt)
        compression_ratio = (1 - (comp_tok / orig_tok)) * 100 if orig_tok > 0 else 0
        
        print("\n--- Results ---")
        print(f"Optimized:  {optimized_prompt}")
        print(f"Latency:    {latency:.2f} ms")
        print(f"Tokens:     {orig_tok} -> {comp_tok}")
        print(f"Ratio:      {compression_ratio:.1f}% reduction")

if __name__ == "__main__":
    # You can comment out interactive_mode() and uncomment evaluate_models_on_dataset() to run the bulk test again.
    interactive_mode()
    # evaluate_models_on_dataset()
