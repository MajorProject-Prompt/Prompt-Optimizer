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
    # Delegates to the unified GPU batched 4-model evaluation pipeline
    import evaluations.generate_test_results as gen
    gen.main()

if __name__ == "__main__":
    import sys
    if "--interactive" in sys.argv:
        interactive_mode()
    else:
        evaluate_models_on_dataset()
