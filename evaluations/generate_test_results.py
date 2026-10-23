"""
Unified SLM Benchmarking & Results Generator:
Evaluates the 4 fine-tuned SLMs on Datasets/test.jsonl using batched GPU inference.

Models Evaluated:
1. Flan-T5-Base (AdamW)       - ./optimizer_flan_adamw
2. Flan-T5-Base (Adafactor)   - ./optimizer_flan_adafactor
3. T5-Small(Adafactor)        - ./optimizer_t5_adafactor
4. T5-Small(AdamW)            - ./optimizer_t5_adamw
"""

import os
import sys
import json
import time
import argparse
import csv
import torch
from typing import Dict, List, Any
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer


def jaccard_similarity(text1: str, text2: str) -> float:
    set1 = set(text1.lower().split())
    set2 = set(text2.lower().split())
    if not set1 and not set2:
        return 1.0
    union = set1.union(set2)
    if not union:
        return 0.0
    return len(set1.intersection(set2)) / len(union)


def run_model_inference(
    model_name: str,
    model_path: str,
    prefix: str,
    prompts: List[str],
    device: torch.device,
    batch_size: int = 64,
    max_target_tokens: int = 150
) -> List[Dict[str, Any]]:
    print(f"\n{'='*70}", flush=True)
    print(f"Loading [{model_name}] from {model_path} onto {device}...", flush=True)
    print(f"{'='*70}", flush=True)

    tok_source = model_path if ("flan" in model_name or os.path.exists(os.path.join(model_path, "tokenizer.json"))) else "t5-small"
    tokenizer = AutoTokenizer.from_pretrained(tok_source, use_fast=False)

    dtype = torch.bfloat16 if device.type == "cuda" else torch.float32
    model = AutoModelForSeq2SeqLM.from_pretrained(model_path, dtype=dtype)
    model.to(device)
    model.eval()

    total_prompts = len(prompts)
    total_batches = (total_prompts + batch_size - 1) // batch_size
    results = []

    print(f"[{model_name}] Starting batched inference on {total_prompts} samples ({total_batches} batches, batch_size={batch_size})...", flush=True)
    t_start = time.perf_counter()

    for b_idx in range(total_batches):
        start_i = b_idx * batch_size
        end_i = min(start_i + batch_size, total_prompts)
        batch_slice = prompts[start_i:end_i]

        input_texts = [prefix + p for p in batch_slice]
        enc = tokenizer(
            input_texts,
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=256
        ).to(device)

        t_batch_start = time.perf_counter()
        with torch.inference_mode():
            outputs = model.generate(
                **enc,
                max_new_tokens=max_target_tokens,
                num_beams=1,
                do_sample=False
            )
        if device.type == "cuda":
            torch.cuda.synchronize()
        batch_duration_ms = (time.perf_counter() - t_batch_start) * 1000.0
        per_item_ms = batch_duration_ms / len(batch_slice)

        decoded = tokenizer.batch_decode(outputs, skip_special_tokens=True)

        for prompt_text, opt_text, input_ids in zip(batch_slice, decoded, enc["input_ids"]):
            orig_tokens = int((input_ids != tokenizer.pad_token_id).sum().item())
            clean_text = opt_text.strip()
            comp_tokens = len(tokenizer.encode(clean_text, truncation=False))
            token_delta = orig_tokens - comp_tokens
            red_pct = ((orig_tokens - comp_tokens) / orig_tokens * 100.0) if orig_tokens > 0 else 0.0

            results.append({
                "output_text": clean_text,
                "orig_tokens": orig_tokens,
                "comp_tokens": comp_tokens,
                "token_delta": token_delta,
                "reduction_pct": red_pct,
                "latency_ms": per_item_ms
            })

        # Periodic progress logging
        if (b_idx + 1) % 20 == 0 or (b_idx + 1) == total_batches:
            processed = end_i
            pct = (processed / total_prompts) * 100.0
            elapsed = time.perf_counter() - t_start
            speed = processed / elapsed if elapsed > 0 else 0.0
            remaining = total_prompts - processed
            eta_mins = (remaining / speed) / 60.0 if speed > 0 else 0.0
            print(
                f"[{model_name}] Batch {b_idx + 1}/{total_batches} ({pct:.1f}%) | "
                f"Processed {processed}/{total_prompts} | {speed:.1f} prompts/sec | "
                f"ETA: {eta_mins:.1f}m",
                flush=True
            )

    total_time = time.perf_counter() - t_start
    print(f"[OK] [{model_name}] Finished {total_prompts} prompts in {total_time:.2f}s ({total_prompts/total_time:.1f} prompts/sec average).", flush=True)

    # Free model from GPU memory
    del model
    del tokenizer
    if device.type == "cuda":
        torch.cuda.empty_cache()

    return results


def main():
    parser = argparse.ArgumentParser(description="Generate benchmark results on Datasets/test.jsonl for all 4 SLMs")
    parser.add_argument("--test_file", type=str, default="Datasets/test.jsonl", help="Path to test.jsonl")
    parser.add_argument("--num_samples", type=int, default=13338, help="Number of samples to evaluate (0 for all)")
    parser.add_argument("--batch_size_t5", type=int, default=64, help="Batch size for T5-Small models")
    parser.add_argument("--batch_size_flan", type=int, default=32, help="Batch size for Flan-T5 models")
    parser.add_argument("--output_csv", type=str, default="evaluations/benchmark_4_slms_results.csv", help="Output comprehensive CSV")
    parser.add_argument("--output_report", type=str, default="evaluations/benchmark_4_slms_report.md", help="Output summary markdown report")
    parser.add_argument("--device", type=str, default="cuda" if torch.cuda.is_available() else "cpu", help="Device (cuda or cpu)")
    args = parser.parse_args()

    print("=" * 80, flush=True)
    print("SLM BENCHMARK & TEST RESULTS GENERATION (4 PRODUCTION SLMS)", flush=True)
    print("=" * 80, flush=True)
    print(f"Test Dataset:     {args.test_file}", flush=True)
    print(f"Target Samples:   {args.num_samples if args.num_samples > 0 else 'ALL'}", flush=True)
    print(f"Compute Device:   {args.device.upper()}", flush=True)
    print(f"T5 Batch Size:    {args.batch_size_t5}", flush=True)
    print(f"Flan Batch Size:  {args.batch_size_flan}", flush=True)
    print(f"Comprehensive CSV:{args.output_csv}", flush=True)
    print(f"Report Markdown:  {args.output_report}", flush=True)
    print("=" * 80, flush=True)

    if not os.path.exists(args.test_file):
        print(f"[ERROR] Test dataset not found at {args.test_file}!", flush=True)
        sys.exit(1)

    device = torch.device(args.device)

    # Load test prompts
    raw_prompts = []
    with open(args.test_file, "r", encoding="utf-8") as f:
        for i, line in enumerate(f):
            if args.num_samples > 0 and i >= args.num_samples:
                break
            line_str = line.strip()
            if not line_str:
                continue
            item = json.loads(line_str)
            raw_prompts.append(item.get("raw_prompt", ""))

    total_samples = len(raw_prompts)
    print(f"[OK] Successfully loaded {total_samples} test prompts from {args.test_file}.\n", flush=True)

    # Define the 4 Models
    model_configs = [
        {
            "id": "flan_adamw",
            "name": "Flan-T5-Base (AdamW)",
            "path": "./optimizer_flan_adamw",
            "prefix": "Optimize this prompt by anticipating follow-up questions:\n",
            "batch_size": args.batch_size_flan
        },
        {
            "id": "flan_adafactor",
            "name": "Flan-T5-Base (Adafactor)",
            "path": "./optimizer_flan_adafactor" if os.path.exists("./optimizer_flan_adafactor") else "./archive_flan_t5/optimizer_v3_flan_adafactor",
            "prefix": "Optimize this prompt by anticipating follow-up questions:\n",
            "batch_size": args.batch_size_flan
        },
        {
            "id": "t5_adafactor",
            "name": "T5-Small(Adafactor)",
            "path": "./optimizer_t5_adafactor" if os.path.exists("./optimizer_t5_adafactor") else "./archive_v1_t5/optimizer_full_adafactor_2",
            "prefix": "optimize prompt: ",
            "batch_size": args.batch_size_t5
        },
        {
            "id": "t5_adamw",
            "name": "T5-Small(AdamW)",
            "path": "./optimizer_t5_adamw" if os.path.exists("./optimizer_t5_adamw") else "./archive_v1_t5/optimizer_full",
            "prefix": "optimize prompt: ",
            "batch_size": args.batch_size_t5
        }
    ]

    all_model_results = {}
    benchmark_start_time = time.time()

    # Execute inference sequentially model-by-model for maximum cache & throughput efficiency
    for cfg in model_configs:
        results = run_model_inference(
            model_name=cfg["name"],
            model_path=cfg["path"],
            prefix=cfg["prefix"],
            prompts=raw_prompts,
            device=device,
            batch_size=cfg["batch_size"]
        )
        all_model_results[cfg["id"]] = results

    total_benchmark_time = time.time() - benchmark_start_time
    print(f"\n{'='*80}", flush=True)
    print(f"[OK] All 4 models evaluated in {total_benchmark_time/60.0:.2f} minutes!", flush=True)
    print(f"{'='*80}\n", flush=True)

    # --------------------------------------------------------------------------
    # Write Comprehensive CSV
    # --------------------------------------------------------------------------
    os.makedirs(os.path.dirname(args.output_csv) or ".", exist_ok=True)
    print(f"Writing comprehensive 4-model results to: {args.output_csv}...", flush=True)

    fieldnames = [
        "index", "raw_prompt",
        # Flan-T5-Base (AdamW)
        "flan_adamw_output", "flan_adamw_tokens", "flan_adamw_red_pct", "flan_adamw_latency_ms",
        # Flan-T5-Base (Adafactor)
        "flan_adafactor_output", "flan_adafactor_tokens", "flan_adafactor_red_pct", "flan_adafactor_latency_ms",
        # T5-Small(Adafactor)
        "t5_adafactor_output", "t5_adafactor_tokens", "t5_adafactor_red_pct", "t5_adafactor_latency_ms",
        # T5-Small(AdamW)
        "t5_adamw_output", "t5_adamw_tokens", "t5_adamw_red_pct", "t5_adamw_latency_ms",
        # Aliases for frontend backward compatibility
        "flan_output", "flan_orig_tokens", "flan_comp_tokens", "flan_reduction_pct", "flan_latency_ms",
        "t5_output", "t5_orig_tokens", "t5_comp_tokens", "t5_reduction_pct", "t5_latency_ms",
        "jaccard_similarity"
    ]

    # Metrics accumulators
    stats = {
        m_id: {
            "total_orig": 0,
            "total_comp": 0,
            "total_latency": 0.0,
            "wins": 0
        }
        for m_id in all_model_results.keys()
    }

    qualitative_samples = []

    with open(args.output_csv, "w", newline="", encoding="utf-8") as f_out:
        writer = csv.DictWriter(f_out, fieldnames=fieldnames)
        writer.writeheader()

        for idx, raw_p in enumerate(raw_prompts):
            r_flan_adamw = all_model_results["flan_adamw"][idx]
            r_flan_adafactor = all_model_results["flan_adafactor"][idx]
            r_t5_adafactor = all_model_results["t5_adafactor"][idx]
            r_t5_adamw = all_model_results["t5_adamw"][idx]

            # Accumulate totals
            for m_id, r in [
                ("flan_adamw", r_flan_adamw),
                ("flan_adafactor", r_flan_adafactor),
                ("t5_adafactor", r_t5_adafactor),
                ("t5_adamw", r_t5_adamw)
            ]:
                stats[m_id]["total_orig"] += r["orig_tokens"]
                stats[m_id]["total_comp"] += r["comp_tokens"]
                stats[m_id]["total_latency"] += r["latency_ms"]

            # Determine winner (highest compression % on this prompt)
            cand_reductions = {
                "flan_adamw": r_flan_adamw["reduction_pct"],
                "flan_adafactor": r_flan_adafactor["reduction_pct"],
                "t5_adafactor": r_t5_adafactor["reduction_pct"],
                "t5_adamw": r_t5_adamw["reduction_pct"]
            }
            best_model = max(cand_reductions, key=cand_reductions.get)
            stats[best_model]["wins"] += 1

            jacc = jaccard_similarity(r_t5_adafactor["output_text"], r_flan_adamw["output_text"])

            row_data = {
                "index": idx + 1,
                "raw_prompt": raw_p.replace("\n", " ").strip(),

                "flan_adamw_output": r_flan_adamw["output_text"].replace("\n", " ").strip(),
                "flan_adamw_tokens": r_flan_adamw["comp_tokens"],
                "flan_adamw_red_pct": f"{r_flan_adamw['reduction_pct']:.2f}",
                "flan_adamw_latency_ms": f"{r_flan_adamw['latency_ms']:.2f}",

                "flan_adafactor_output": r_flan_adafactor["output_text"].replace("\n", " ").strip(),
                "flan_adafactor_tokens": r_flan_adafactor["comp_tokens"],
                "flan_adafactor_red_pct": f"{r_flan_adafactor['reduction_pct']:.2f}",
                "flan_adafactor_latency_ms": f"{r_flan_adafactor['latency_ms']:.2f}",

                "t5_adafactor_output": r_t5_adafactor["output_text"].replace("\n", " ").strip(),
                "t5_adafactor_tokens": r_t5_adafactor["comp_tokens"],
                "t5_adafactor_red_pct": f"{r_t5_adafactor['reduction_pct']:.2f}",
                "t5_adafactor_latency_ms": f"{r_t5_adafactor['latency_ms']:.2f}",

                "t5_adamw_output": r_t5_adamw["output_text"].replace("\n", " ").strip(),
                "t5_adamw_tokens": r_t5_adamw["comp_tokens"],
                "t5_adamw_red_pct": f"{r_t5_adamw['reduction_pct']:.2f}",
                "t5_adamw_latency_ms": f"{r_t5_adamw['latency_ms']:.2f}",

                # Compatibility columns matching flan_vs_t5_results.csv
                "flan_output": r_flan_adamw["output_text"].replace("\n", " ").strip(),
                "flan_orig_tokens": r_flan_adamw["orig_tokens"],
                "flan_comp_tokens": r_flan_adamw["comp_tokens"],
                "flan_reduction_pct": f"{r_flan_adamw['reduction_pct']:.2f}",
                "flan_latency_ms": f"{r_flan_adamw['latency_ms']:.2f}",

                "t5_output": r_t5_adafactor["output_text"].replace("\n", " ").strip(),
                "t5_orig_tokens": r_t5_adafactor["orig_tokens"],
                "t5_comp_tokens": r_t5_adafactor["comp_tokens"],
                "t5_reduction_pct": f"{r_t5_adafactor['reduction_pct']:.2f}",
                "t5_latency_ms": f"{r_t5_adafactor['latency_ms']:.2f}",

                "jaccard_similarity": f"{jacc * 100.0:.2f}"
            }
            writer.writerow(row_data)

            if len(qualitative_samples) < 10:
                qualitative_samples.append({
                    "raw": raw_p,
                    "flan_adamw": r_flan_adamw,
                    "flan_adafactor": r_flan_adafactor,
                    "t5_adafactor": r_t5_adafactor,
                    "t5_adamw": r_t5_adamw
                })

    # Also sync to evaluations/flan_vs_t5_results.csv so web app and eval_store read the newly generated data
    flan_vs_t5_dest = "evaluations/flan_vs_t5_results.csv"
    if args.output_csv != flan_vs_t5_dest:
        import shutil
        shutil.copyfile(args.output_csv, flan_vs_t5_dest)
        print(f"[OK] Synced results to {flan_vs_t5_dest} for Web Dashboard.", flush=True)

    # Also sync to test_results.csv in root for legacy test suite
    shutil.copyfile(args.output_csv, "test_results.csv")
    print(f"[OK] Synced results to test_results.csv.", flush=True)

    # --------------------------------------------------------------------------
    # Generate Comprehensive Markdown Report
    # --------------------------------------------------------------------------
    print(f"Generating summary Markdown report to {args.output_report}...", flush=True)

    rep_lines = [
        f"# Empirical Benchmark: 4 Production SLMs ({total_samples:,} Samples on GPU)",
        "",
        "## 1. Executive Summary",
        f"Comprehensive empirical benchmark of the **4 fine-tuned Small Language Models (SLMs)** across all **{total_samples:,} held-out prompts** in `Datasets/test.jsonl`.",
        "",
        f"- **Test Set:** `{args.test_file}` ({total_samples:,} samples)",
        f"- **Hardware Platform:** `{torch.cuda.get_device_name(0) if device.type == 'cuda' else 'CPU'}`",
        f"- **Total Duration:** `{total_benchmark_time:.2f} seconds` ({total_benchmark_time/60.0:.1f} mins)",
        f"- **Effective Throughput:** `{total_samples / total_benchmark_time * 4:.1f} inferences/sec across all models`",
        "",
        "---",
        "",
        "## 2. Key Quantitative Findings",
        "",
        "| Evaluation Metric | Flan-T5-Base (AdamW) | Flan-T5-Base (Adafactor) | T5-Small(Adafactor) | T5-Small(AdamW) |",
        "| :--- | :---: | :---: | :---: | :---: |",
        f"| **Architecture** | Seq2Seq (Flan-T5) | Seq2Seq (Flan-T5) | Seq2Seq (T5) | Seq2Seq (T5) |",
        f"| **Total Parameters** | 247,577,856 (~248M) | 247,577,856 (~248M) | 60,506,624 (~60.5M) | 60,506,624 (~60.5M) |",
        f"| **Optimizer Algorithm** | AdamW (`lr=5e-5`) | Adafactor (`lr=1e-3`) | Adafactor (`lr=1e-3`) | AdamW (`lr=5e-5`) |",
        f"| **Total Original Tokens** | {stats['flan_adamw']['total_orig']:,} | {stats['flan_adafactor']['total_orig']:,} | {stats['t5_adafactor']['total_orig']:,} | {stats['t5_adamw']['total_orig']:,} |",
        f"| **Total Output Tokens** | {stats['flan_adamw']['total_comp']:,} | {stats['flan_adafactor']['total_comp']:,} | {stats['t5_adafactor']['total_comp']:,} | {stats['t5_adamw']['total_comp']:,} |",
    ]

    red_flan_adamw = (1.0 - (stats['flan_adamw']['total_comp'] / stats['flan_adamw']['total_orig'])) * 100.0 if stats['flan_adamw']['total_orig'] > 0 else 0.0
    red_flan_ada = (1.0 - (stats['flan_adafactor']['total_comp'] / stats['flan_adafactor']['total_orig'])) * 100.0 if stats['flan_adafactor']['total_orig'] > 0 else 0.0
    red_t5_ada = (1.0 - (stats['t5_adafactor']['total_comp'] / stats['t5_adafactor']['total_orig'])) * 100.0 if stats['t5_adafactor']['total_orig'] > 0 else 0.0
    red_t5_adamw = (1.0 - (stats['t5_adamw']['total_comp'] / stats['t5_adamw']['total_orig'])) * 100.0 if stats['t5_adamw']['total_orig'] > 0 else 0.0

    avg_lat_flan_adamw = stats['flan_adamw']['total_latency'] / total_samples if total_samples > 0 else 0.0
    avg_lat_flan_ada = stats['flan_adafactor']['total_latency'] / total_samples if total_samples > 0 else 0.0
    avg_lat_t5_ada = stats['t5_adafactor']['total_latency'] / total_samples if total_samples > 0 else 0.0
    avg_lat_t5_adamw = stats['t5_adamw']['total_latency'] / total_samples if total_samples > 0 else 0.0

    win_flan_adamw = (stats['flan_adamw']['wins'] / total_samples) * 100.0 if total_samples > 0 else 0.0
    win_flan_ada = (stats['flan_adafactor']['wins'] / total_samples) * 100.0 if total_samples > 0 else 0.0
    win_t5_ada = (stats['t5_adafactor']['wins'] / total_samples) * 100.0 if total_samples > 0 else 0.0
    win_t5_adamw = (stats['t5_adamw']['wins'] / total_samples) * 100.0 if total_samples > 0 else 0.0

    rep_lines.extend([
        f"| **Aggregate Token Reduction** | **{red_flan_adamw:.2f}%** | **{red_flan_ada:.2f}%** | **{red_t5_ada:.2f}%** | **{red_t5_adamw:.2f}%** |",
        f"| **Average Inference Latency** | **{avg_lat_flan_adamw:.2f} ms** | **{avg_lat_flan_ada:.2f} ms** | **{avg_lat_t5_ada:.2f} ms** | **{avg_lat_t5_adamw:.2f} ms** |",
        f"| **Tournament Win Count** | **{stats['flan_adamw']['wins']:,}** ({win_flan_adamw:.1f}%) | **{stats['flan_adafactor']['wins']:,}** ({win_flan_ada:.1f}%) | **{stats['t5_adafactor']['wins']:,}** ({win_t5_ada:.1f}%) | **{stats['t5_adamw']['wins']:,}** ({win_t5_adamw:.1f}%) |",
        "",
        "---",
        "",
        "## 3. Qualitative Samples Comparison (First 5 Prompts)",
        ""
    ])

    for i, s in enumerate(qualitative_samples[:5]):
        rep_lines.extend([
            f"### Sample #{i + 1}",
            f"- **Raw Prompt:** `{s['raw'][:150]}...`",
            f"- **Flan-T5-Base (AdamW):** `{s['flan_adamw']['output_text'][:150]}...`",
            f"  - Tokens: **{s['flan_adamw']['comp_tokens']}** | Reduction: **{s['flan_adamw']['reduction_pct']:.1f}%** | Latency: **{s['flan_adamw']['latency_ms']:.2f} ms**",
            f"- **Flan-T5-Base (Adafactor):** `{s['flan_adafactor']['output_text'][:150]}...`",
            f"  - Tokens: **{s['flan_adafactor']['comp_tokens']}** | Reduction: **{s['flan_adafactor']['reduction_pct']:.1f}%** | Latency: **{s['flan_adafactor']['latency_ms']:.2f} ms**",
            f"- **T5-Small(Adafactor):** `{s['t5_adafactor']['output_text'][:150]}...`",
            f"  - Tokens: **{s['t5_adafactor']['comp_tokens']}** | Reduction: **{s['t5_adafactor']['reduction_pct']:.1f}%** | Latency: **{s['t5_adafactor']['latency_ms']:.2f} ms**",
            f"- **T5-Small(AdamW):** `{s['t5_adamw']['output_text'][:150]}...`",
            f"  - Tokens: **{s['t5_adamw']['comp_tokens']}** | Reduction: **{s['t5_adamw']['reduction_pct']:.1f}%** | Latency: **{s['t5_adamw']['latency_ms']:.2f} ms**",
            "",
            "---",
            ""
        ])

    with open(args.output_report, "w", encoding="utf-8") as f_rep:
        f_rep.write("\n".join(rep_lines))

    print(f"[OK] Summary report generated at: {args.output_report}", flush=True)
    print("\nBenchmark generation fully complete!", flush=True)


if __name__ == "__main__":
    main()
