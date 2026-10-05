from datasets import load_dataset
ds = load_dataset("agentlans/prompt-quality")

print(ds[0])