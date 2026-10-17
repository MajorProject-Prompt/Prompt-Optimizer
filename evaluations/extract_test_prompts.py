import csv
import json

csv_file = "Datasets/agentlans-prompt-quality/agentlans_prompt-quality_train.csv"
output_file = "Datasets/test.jsonl"
skip_count = 66468

print(f"Reading from {csv_file}...")
print(f"Skipping first {skip_count} prompts...")

with open(csv_file, 'r', encoding='utf-8') as f_in, \
     open(output_file, 'w', encoding='utf-8') as f_out:
     
    reader = csv.DictReader(f_in)
    
    # Skip the first 66,468 rows
    for _ in range(skip_count):
        try:
            next(reader)
        except StopIteration:
            break
            
    # Write the remaining to test.jsonl
    remaining_count = 0
    for row in reader:
        prompt_text = row.get('prompt', '')
        if prompt_text.strip():
            json_line = json.dumps({"raw_prompt": prompt_text})
            f_out.write(json_line + '\n')
            remaining_count += 1
            
print(f"Successfully extracted {remaining_count} remaining prompts to {output_file}!")
