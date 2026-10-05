import os
import csv
import random
import requests
import json
from tqdm import tqdm

def generate_optimized_prompts(input_csv, output_jsonl, sample_size=100, model_name="deepseek-r1-distill-llama-8b"):
    print(f"Loading {input_csv}...")
    # Read the dataset using standard csv module
    rows = []
    try:
        with open(input_csv, 'r', encoding='utf-8', errors='ignore') as f:
            reader = csv.DictReader(f)
            for row in reader:
                rows.append(row)
    except Exception as e:
        print(f"Failed to read CSV: {e}")
        return

    # We will take a sample to generate synthetic "optimized" targets.
    if len(rows) > sample_size:
        df_sample = random.sample(rows, sample_size)
    else:
        df_sample = rows
    
    print(f"Generating optimized prompts for {sample_size} samples using LM Studio (DeepSeek R1)...")
    with open(output_jsonl, 'w', encoding='utf-8') as f:
        for row in tqdm(df_sample, total=len(df_sample)):
            raw_prompt = str(row['prompt'])
            if len(raw_prompt.strip()) < 5:
                continue
                
            try:
                # NEW REASONING SYSTEM PROMPT
                system_prompt = """You are an expert prompt engineer and anticipatory reasoning agent. 
Please rewrite the following user prompt to make it highly detailed and optimized for an LLM. 
CRITICAL INSTRUCTION: You must anticipate 4 to 5 likely follow-up questions or logical next steps the user would take after asking this initial prompt. Preemptively weave context, instructions, or requested formatting into the refined prompt to address those future needs right now.
Return ONLY the rewritten prompt without any preamble, conversational filler, or explicit breakdown of the follow-up questions."""
                
                # Ask LM Studio (OpenAI-compatible endpoint) to rewrite and optimize the prompt
                response = requests.post(
                    "http://localhost:1238/v1/chat/completions",
                    json={
                        "model": "deepseek-r1-distill-llama-8b",
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": f"Original Prompt: {raw_prompt}"}
                        ],
                        "temperature": 0.6,
                        "stream": False
                    }
                )
                
                if response.status_code == 200:
                    data = response.json()
                    optimized_prompt = data["choices"][0]["message"]["content"].strip()
                    
                    # Save pair as JSONL
                    record = {
                        "raw_prompt": raw_prompt,
                        "optimized_prompt": optimized_prompt,
                        "original_quality": row.get('quality', 0.0)
                    }
                    f.write(json.dumps(record) + "\n")
                else:
                    print(f"LM Studio Error ({response.status_code}): {response.text}")

            except requests.exceptions.ConnectionError:
                print("Failed to connect to LM Studio. Make sure the Local Server is running on port 1234.")
                break
            except Exception as e:
                print(f"Error processing prompt: {e}")
                
    print(f"Finished writing optimized pairs to {output_jsonl}")

if __name__ == "__main__":
    input_file = "Datasets/agentlans-prompt-quality/agentlans_prompt-quality_train.csv"
    
    # NEW OUTPUT FILE
    output_file = "Datasets/deepseek_prompts_1000.jsonl"
    
    # Generate 100 pairs for demonstration using DeepSeek
    generate_optimized_prompts(input_file, output_file, sample_size=1000)
