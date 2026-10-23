"""
GPU Batched Benchmark: Flan-T5-Base (AdamW) vs. T5-Small (Adafactor)
Evaluates token compression, latency, throughput, and lexical similarity on NVIDIA RTX 4070.
"""

import os
import sys
import json
import time
import argparse
import csv
import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

def jaccard_similarity(text1, text2):
    set1 = set(text1.lower().split())
    set2 = set(text2.lower().split())
    if not set1 and not set2:
        return 1.0
    union = set1.union(set2)
    if not union:
        return 0.0
    return len(set1.intersection(set2)) / len(union)

def load_seq2seq(model_path, tokenizer_source, device):
    print(f"Loading model from: {model_path} ...", flush=True)
    tokenizer = AutoTokenizer.from_pretrained(tokenizer_source, use_fast=False)
    dtype = torch.bfloat16 if device.type == "cuda" else torch.float32
    model = AutoModelForSeq2SeqLM.from_pretrained(model_path, torch_dtype=dtype)
    model.to(device)
    model.eval()
    return model, tokenizer

def generate_batch(model, tokenizer, device, prompts, prefix, max_target_tokens=256):
    input_texts = [prefix + p for p in prompts]
    enc = tokenizer(input_texts, return_tensors="pt", padding=True, truncation=True, max_length=512).to(device)

    start_time = time.perf_counter()
    with torch.inference_mode():
        outputs = model.generate(
            **enc,
            max_new_tokens=max_target_tokens,
            num_beams=1,
            do_sample=False
        )
    if device.type == "cuda":
        torch.cuda.synchronize()
    total_batch_ms = (time.perf_counter() - start_time) * 1000
    per_item_ms = total_batch_ms / len(prompts)

    decoded = tokenizer.batch_decode(outputs, skip_special_tokens=True)

    batch_results = []
    for prompt, opt_text, input_ids in zip(prompts, decoded, enc["input_ids"]):
        orig_tokens = (input_ids != tokenizer.pad_token_id).sum().item()
        clean_opt = opt_text.strip()
        comp_tokens = len(tokenizer.encode(clean_opt))
        reduction_pct = ((orig_tokens - comp_tokens) / orig_tokens * 100) if orig_tokens > 0 else 0.0

        batch_results.append({
            "text": clean_opt,
            "orig_tokens": orig_tokens,
            "comp_tokens": comp_tokens,
            "reduction_pct": reduction_pct,
            "latency_ms": per_item_ms
        })

    return batch_results

def run_benchmark(
    num_samples=13338,
    batch_size=64,
    test_file="Datasets/test.jsonl",
    t5_path="./optimizer_t5_adafactor" if os.path.exists("./optimizer_t5_adafactor") else "./archive_v1_t5/optimizer_full_adafactor_2",
    flan_path="./optimizer_flan_adamw",
    output_csv="evaluations/flan_vs_t5_results.csv",
    output_md="evaluations/flan_vs_t5_report.md"
):
    print("=" * 75, flush=True)
    print(f"LARGE-SCALE GPU BENCHMARK: Flan-T5-Base (AdamW) vs. T5-Small (Adafactor)", flush=True)
    print("=" * 75, flush=True)
    print(f"Test Set:        {test_file}", flush=True)
    print(f"Model A (T5-Sm): {t5_path}", flush=True)
    print(f"Model B (Flan):  {flan_path}", flush=True)
    print(f"Target Samples:  {num_samples}", flush=True)
    print(f"Batch Size:      {batch_size}", flush=True)
    print(f"Output CSV:      {output_csv}", flush=True)
    print(f"Output Report:   {output_md}", flush=True)
    print("=" * 75, flush=True)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if device.type != "cuda":
        print("[WARNING] CUDA is not available! Running on CPU will be significantly slower.", flush=True)
    else:
        print(f"[OK] Running on CUDA Device: {torch.cuda.get_device_name(0)}", flush=True)

    # 1. Load prompts
    prompts = []
    with open(test_file, 'r', encoding='utf-8') as f:
        for i, line in enumerate(f):
            if num_samples > 0 and i >= num_samples:
                break
            line_str = line.strip()
            if not line_str:
                continue
            data = json.loads(line_str)
            prompts.append(data.get("raw_prompt", ""))

    total_prompts = len(prompts)
    print(f"[OK] Successfully loaded {total_prompts} evaluation prompts.\n", flush=True)

    # 2. Load models
    t5_model, t5_tok = load_seq2seq(t5_path, "t5-small", device)
    flan_model, flan_tok = load_seq2seq(flan_path, flan_path, device)

    t5_prefix = "optimize prompt: "
    flan_prefix = "Optimize this prompt by anticipating follow-up questions:\n"

    # CSV headers
    os.makedirs(os.path.dirname(output_csv) or ".", exist_ok=True)
    csv_file = open(output_csv, mode="w", newline="", encoding="utf-8")
    fieldnames = [
        "index", "raw_prompt",
        "t5_output", "t5_orig_tokens", "t5_comp_tokens", "t5_reduction_pct", "t5_latency_ms",
        "flan_output", "flan_orig_tokens", "flan_comp_tokens", "flan_reduction_pct", "flan_latency_ms",
        "jaccard_similarity"
    ]
    csv_writer = csv.DictWriter(csv_file, fieldnames=fieldnames)
    csv_writer.writeheader()

    # Metrics accumulators
    t5_total_orig = 0
    t5_total_comp = 0
    t5_total_latency = 0.0

    flan_total_orig = 0
    flan_total_comp = 0
    flan_total_latency = 0.0

    total_jaccard = 0.0
    t5_wins = 0
    flan_wins = 0
    ties = 0

    qualitative_samples = []
    start_benchmark_time = time.time()

    print(f"Beginning batched inference across {total_prompts} samples...", flush=True)

    for i in range(0, total_prompts, batch_size):
        batch_prompts = prompts[i:i + batch_size]

        t5_res = generate_batch(t5_model, t5_tok, device, batch_prompts, t5_prefix)
        flan_res = generate_batch(flan_model, flan_tok, device, batch_prompts, flan_prefix)

        for j, (p, r_t5, r_flan) in enumerate(zip(batch_prompts, t5_res, flan_res)):
            idx = i + j + 1
            jacc = jaccard_similarity(r_t5["text"], r_flan["text"])

            t5_total_orig += r_t5["orig_tokens"]
            t5_total_comp += r_t5["comp_tokens"]
            t5_total_latency += r_t5["latency_ms"]

            flan_total_orig += r_flan["orig_tokens"]
            flan_total_comp += r_flan["comp_tokens"]
            flan_total_latency += r_flan["latency_ms"]

            total_jaccard += jacc

            if r_flan["reduction_pct"] > r_t5["reduction_pct"]:
                flan_wins += 1
            elif r_t5["reduction_pct"] > r_flan["reduction_pct"]:
                t5_wins += 1
            else:
                ties += 1

            csv_writer.writerow({
                "index": idx,
                "raw_prompt": p.replace("\n", " ").strip(),
                "t5_output": r_t5["text"].replace("\n", " ").strip(),
                "t5_orig_tokens": r_t5["orig_tokens"],
                "t5_comp_tokens": r_t5["comp_tokens"],
                "t5_reduction_pct": f"{r_t5['reduction_pct']:.2f}",
                "t5_latency_ms": f"{r_t5['latency_ms']:.2f}",
                "flan_output": r_flan["text"].replace("\n", " ").strip(),
                "flan_orig_tokens": r_flan["orig_tokens"],
                "flan_comp_tokens": r_flan["comp_tokens"],
                "flan_reduction_pct": f"{r_flan['reduction_pct']:.2f}",
                "flan_latency_ms": f"{r_flan['latency_ms']:.2f}",
                "jaccard_similarity": f"{jacc * 100:.2f}"
            })

            if len(qualitative_samples) < 10:
                qualitative_samples.append({
                    "raw": p,
                    "t5_out": r_t5["text"],
                    "t5_tokens": r_t5["comp_tokens"],
                    "t5_red": r_t5["reduction_pct"],
                    "t5_lat": r_t5["latency_ms"],
                    "flan_out": r_flan["text"],
                    "flan_tokens": r_flan["comp_tokens"],
                    "flan_red": r_flan["reduction_pct"],
                    "flan_lat": r_flan["latency_ms"],
                    "jaccard": jacc * 100
                })

        csv_file.flush()
        processed = min(i + batch_size, total_prompts)
        if processed % 500 == 0 or processed == total_prompts:
            elapsed = time.time() - start_benchmark_time
            rate = processed / elapsed if elapsed > 0 else 0
            eta_mins = ((total_prompts - processed) / rate / 60) if rate > 0 else 0
            print(f"Progress: {processed}/{total_prompts} samples ({processed/total_prompts*100:.1f}%) | Speed: {rate:.1f} samples/sec | ETA: {eta_mins:.1f}m | Elapsed: {elapsed:.1f}s", flush=True)

    csv_file.close()
    total_elapsed = time.time() - start_benchmark_time

    # Compute aggregates
    t5_agg_reduction = ((t5_total_orig - t5_total_comp) / t5_total_orig * 100) if t5_total_orig > 0 else 0.0
    flan_agg_reduction = ((flan_total_orig - flan_total_comp) / flan_total_orig * 100) if flan_total_orig > 0 else 0.0

    t5_mean_latency = t5_total_latency / total_prompts if total_prompts > 0 else 0.0
    flan_mean_latency = flan_total_latency / total_prompts if total_prompts > 0 else 0.0
    mean_jaccard = (total_jaccard / total_prompts * 100) if total_prompts > 0 else 0.0

    print("\n" + "=" * 75, flush=True)
    print("BENCHMARK EXECUTION COMPLETE", flush=True)
    print("=" * 75, flush=True)
    print(f"Total Duration:        {total_elapsed:.2f} seconds ({total_prompts / total_elapsed:.1f} samples/sec)", flush=True)
    print(f"T5-Small Token Red:    {t5_agg_reduction:.2f}% (Avg Latency: {t5_mean_latency:.2f} ms)", flush=True)
    print(f"Flan-T5 Token Red:     {flan_agg_reduction:.2f}% (Avg Latency: {flan_mean_latency:.2f} ms)", flush=True)
    print(f"Mean Jaccard Overlap:  {mean_jaccard:.2f}%", flush=True)
    print(f"Win Rates:             Flan-T5: {flan_wins}/{total_prompts} ({flan_wins/total_prompts*100:.1f}%), T5-Small: {t5_wins}/{total_prompts} ({t5_wins/total_prompts*100:.1f}%)", flush=True)
    print(f"Results CSV:           {output_csv}", flush=True)

    # Write Markdown Report
    os.makedirs(os.path.dirname(output_md) or ".", exist_ok=True)
    with open(output_md, "w", encoding="utf-8") as f:
        f.write(f"# Empirical Comparison: Flan-T5-Base (AdamW) vs. T5-Small (Adafactor) ({total_prompts} Samples on GPU)\n\n")
        f.write("## 1. Overview\n")
        f.write(f"This benchmark evaluates the architectural transition from T5-Small (60.5M parameters) to Flan-T5-Base (247.6M parameters):\n")
        f.write(f"- **Model A:** `{t5_path}` (T5-Small fine-tuned with Adafactor)\n")
        f.write(f"- **Model B:** `{flan_path}` (Flan-T5-Base fine-tuned with AdamW)\n\n")
        f.write(f"- **Test Set:** `{test_file}` ({total_prompts} evaluated samples)\n")
        f.write(f"- **Execution Device:** `CUDA ({torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU'})`\n")
        f.write(f"- **Batch Size:** {batch_size}\n")
        f.write(f"- **Total Duration:** {total_elapsed:.2f} seconds ({total_prompts / total_elapsed:.1f} samples/sec)\n\n")
        f.write("---\n\n")

        f.write("## 2. Key Quantitative Findings\n\n")
        f.write("| Evaluation Metric | T5-Small (Adafactor, 60.5M) | Flan-T5-Base (AdamW, 247.6M) | Delta (Flan-T5 vs T5-Small) |\n")
        f.write("| :--- | :---: | :---: | :---: |\n")
        f.write(f"| **Parameters** | 60,506,624 | 247,577,856 | +187,071,232 (4.09x) |\n")
        f.write(f"| **Total Original Tokens** | {t5_total_orig:,} | {flan_total_orig:,} | Scaled Tokenizer Count |\n")
        f.write(f"| **Total Output Tokens** | {t5_total_comp:,} | {flan_total_comp:,} | Generated Tokens |\n")
        f.write(f"| **Aggregate Token Reduction** | **{t5_agg_reduction:.2f}%** | **{flan_agg_reduction:.2f}%** | **{flan_agg_reduction - t5_agg_reduction:+.2f}%** |\n")
        f.write(f"| **Average Latency per Prompt** | **{t5_mean_latency:.2f} ms** | **{flan_mean_latency:.2f} ms** | **{flan_mean_latency - t5_mean_latency:+.2f} ms** |\n")
        f.write(f"| **Win Rate (Higher Compression)** | {t5_wins} / {total_prompts} ({t5_wins/total_prompts*100:.1f}%) | {flan_wins} / {total_prompts} ({flan_wins/total_prompts*100:.1f}%) | {ties} ties |\n")
        f.write(f"| **Mean Jaccard Similarity** | {mean_jaccard:.2f}% | {mean_jaccard:.2f}% | Inter-model Lexical Overlap |\n\n")
        f.write("---\n\n")

        f.write("## 3. Qualitative Comparison (First 10 Samples)\n\n")
        for k, s in enumerate(qualitative_samples, 1):
            f.write(f"### Sample #{k}\n")
            f.write(f"- **Raw Prompt:** `{s['raw'][:140]}...`\n")
            f.write(f"- **T5-Small Output:** `{s['t5_out'][:140]}...`\n")
            f.write(f"  - Tokens: **{s['t5_tokens']}** | Reduction: **{s['t5_red']:.1f}%** | Latency: **{s['t5_lat']:.2f} ms**\n")
            f.write(f"- **Flan-T5 Output:** `{s['flan_out'][:140]}...`\n")
            f.write(f"  - Tokens: **{s['flan_tokens']}** | Reduction: **{s['flan_red']:.1f}%** | Latency: **{s['flan_lat']:.2f} ms**\n")
            f.write(f"- **Jaccard Agreement:** **{s['jaccard']:.1f}%**\n\n")
            f.write("---\n\n")

    print(f"[OK] Report generated at: {output_md}", flush=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--num_samples", type=int, default=13338)
    parser.add_argument("--batch_size", type=int, default=32)
    parser.add_argument("--test_file", type=str, default="Datasets/test.jsonl")
    args = parser.parse_args()

    run_benchmark(
        num_samples=args.num_samples,
        batch_size=args.batch_size,
        test_file=args.test_file
    )
