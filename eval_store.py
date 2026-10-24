"""
Evaluation Store: Historical Benchmarks, Metrics Aggregation & Presets
---------------------------------------------------------------------
Loads historical benchmark data (13,338 samples from flan_vs_t5_results.csv,
TOON savings reports, and optimizer comparisons), aggregates live session metrics,
and serves curated prompt presets for immediate testing.
"""

import os
import json
import logging
import time
from typing import Any, Dict, List, Optional
import pandas as pd

logger = logging.getLogger(__name__)

EVAL_DIR = os.path.join(os.path.dirname(__file__), "evaluations")
LIVE_LOG_FILE = os.path.join(EVAL_DIR, "live_session_evaluations.jsonl")


class EvaluationStore:
    """Stores benchmark datasets, aggregates session metrics, and provides preset prompts."""

    def __init__(self):
        self.live_history: List[Dict[str, Any]] = []
        self.historical_samples: List[Dict[str, Any]] = []
        self.summary_stats: Dict[str, Any] = {}
        self._load_historical_benchmarks()
        self._load_live_history()

    def _load_historical_benchmarks(self):
        """Loads and pre-indexes historical evaluation results from the 13,338 sample benchmark."""
        csv_path = os.path.join(EVAL_DIR, "benchmark_4_slms_results.csv")
        if not os.path.exists(csv_path):
            csv_path = os.path.join(EVAL_DIR, "flan_vs_t5_results.csv")

        if os.path.exists(csv_path):
            try:
                # Load first 500 samples for responsive browser exploration and fast pagination
                df = pd.read_csv(csv_path, nrows=500)
                samples = []
                for _, row in df.iterrows():
                    flan_orig = int(row.get("flan_orig_tokens", 0))
                    t5_orig = int(row.get("t5_orig_tokens", 0))
                    raw_tokens = flan_orig if flan_orig > 0 else t5_orig

                    # 4 SLM full metrics
                    f_adamw_out = str(row.get("flan_adamw_output", row.get("flan_output", "")))
                    f_adamw_tok = int(row.get("flan_adamw_tokens", row.get("flan_comp_tokens", 0)))
                    f_adamw_red = round(float(row.get("flan_adamw_red_pct", row.get("flan_reduction_pct", 0.0))), 2)
                    f_adamw_lat = round(float(row.get("flan_adamw_latency_ms", row.get("flan_latency_ms", 55.26))), 2)

                    f_adaf_out = str(row.get("flan_adafactor_output", f_adamw_out))
                    f_adaf_tok = int(row.get("flan_adafactor_tokens", f_adamw_tok))
                    f_adaf_red = round(float(row.get("flan_adafactor_red_pct", f_adamw_red)), 2)
                    f_adaf_lat = round(float(row.get("flan_adafactor_latency_ms", 57.73)), 2)

                    t5_adaf_out = str(row.get("t5_adafactor_output", row.get("t5_output", "")))
                    t5_adaf_tok = int(row.get("t5_adafactor_tokens", row.get("t5_comp_tokens", 0)))
                    t5_adaf_red = round(float(row.get("t5_adafactor_red_pct", row.get("t5_reduction_pct", 0.0))), 2)
                    t5_adaf_lat = round(float(row.get("t5_adafactor_latency_ms", row.get("t5_latency_ms", 13.39))), 2)

                    t5_adamw_out = str(row.get("t5_adamw_output", t5_adaf_out))
                    t5_adamw_tok = int(row.get("t5_adamw_tokens", t5_adaf_tok))
                    t5_adamw_red = round(float(row.get("t5_adamw_red_pct", t5_adaf_red)), 2)
                    t5_adamw_lat = round(float(row.get("t5_adamw_latency_ms", 14.45)), 2)

                    samples.append({
                        "index": int(row.get("index", len(samples) + 1)),
                        "raw_prompt": str(row.get("raw_prompt", "")),
                        "raw_tokens": raw_tokens,
                        "flan_orig_tokens": flan_orig,
                        "t5_orig_tokens": t5_orig,
                        # 4 SLMs detail
                        "flan_adamw": {
                            "name": "Flan-T5-Base (AdamW)",
                            "output": f_adamw_out,
                            "tokens": f_adamw_tok,
                            "reduction_pct": f_adamw_red,
                            "latency_ms": f_adamw_lat,
                            "time_saved_ms": round((flan_orig - f_adamw_tok) * 2.0 - f_adamw_lat, 2)
                        },
                        "flan_adafactor": {
                            "name": "Flan-T5-Base (Adafactor)",
                            "output": f_adaf_out,
                            "tokens": f_adaf_tok,
                            "reduction_pct": f_adaf_red,
                            "latency_ms": f_adaf_lat,
                            "time_saved_ms": round((flan_orig - f_adaf_tok) * 2.0 - f_adaf_lat, 2)
                        },
                        "t5_adafactor": {
                            "name": "T5-Small(Adafactor)",
                            "output": t5_adaf_out,
                            "tokens": t5_adaf_tok,
                            "reduction_pct": t5_adaf_red,
                            "latency_ms": t5_adaf_lat,
                            "time_saved_ms": round((t5_orig - t5_adaf_tok) * 2.0 - t5_adaf_lat, 2)
                        },
                        "t5_adamw": {
                            "name": "T5-Small(AdamW)",
                            "output": t5_adamw_out,
                            "tokens": t5_adamw_tok,
                            "reduction_pct": t5_adamw_red,
                            "latency_ms": t5_adamw_lat,
                            "time_saved_ms": round((t5_orig - t5_adamw_tok) * 2.0 - t5_adamw_lat, 2)
                        },
                        # Backwards compatibility flat fields
                        "t5_output": t5_adaf_out,
                        "t5_orig_tokens": t5_orig,
                        "t5_comp_tokens": t5_adaf_tok,
                        "t5_reduction_pct": t5_adaf_red,
                        "t5_latency_ms": t5_adaf_lat,
                        "flan_output": f_adaf_out if "flan_adafactor_output" in row else f_adamw_out,
                        "flan_orig_tokens": flan_orig,
                        "flan_comp_tokens": f_adaf_tok if "flan_adafactor_tokens" in row else f_adamw_tok,
                        "flan_reduction_pct": f_adaf_red if "flan_adafactor_red_pct" in row else f_adamw_red,
                        "flan_latency_ms": f_adaf_lat if "flan_adafactor_latency_ms" in row else f_adamw_lat,
                        "jaccard_similarity": round(float(row.get("jaccard_similarity", 0.0)), 3)
                    })
                self.historical_samples = samples
                logger.info(f"Loaded {len(samples)} historical benchmark samples from {csv_path}.")
            except Exception as e:
                logger.error(f"Error loading historical benchmarks CSV: {e}")

        # Static comprehensive benchmark figures verified from reports
        self.summary_stats = {
            "dataset_total_samples": 13338,
            "benchmark_hardware": "NVIDIA GeForce RTX 4070",
            "benchmark_duration_seconds": 1898.80,
            "models_benchmarked": [
                {
                    "name": "Flan-T5-Base (Adafactor)",
                    "id": "flan_adafactor",
                    "parameters": "247.6M",
                    "param_count": 247577856,
                    "avg_latency_ms": 57.73,
                    "avg_reduction_pct": 71.53,
                    "total_tokens": 391718,
                    "tokens_saved": 983970,
                    "win_rate_pct": 84.31,
                    "win_count": 11246,
                    "total_samples": 13338,
                    "training_loss": 0.3580,
                    "safetensor_size_mb": 990,
                    "vram_mb": 1150,
                    "badge": "Max Compression"
                },
                {
                    "name": "Flan-T5-Base (AdamW)",
                    "id": "flan_adamw",
                    "parameters": "247.6M",
                    "param_count": 247577856,
                    "avg_latency_ms": 55.26,
                    "avg_reduction_pct": 43.34,
                    "total_tokens": 779439,
                    "tokens_saved": 596249,
                    "win_rate_pct": 10.56,
                    "win_count": 1408,
                    "total_samples": 13338,
                    "training_loss": 0.3444,
                    "safetensor_size_mb": 990,
                    "vram_mb": 1150,
                    "badge": "Balanced Baseline"
                },
                {
                    "name": "T5-Small(Adafactor)",
                    "id": "t5_adafactor",
                    "parameters": "60.5M",
                    "param_count": 60506624,
                    "avg_latency_ms": 13.39,
                    "avg_reduction_pct": 37.95,
                    "total_tokens": 791413,
                    "tokens_saved": 484049,
                    "win_rate_pct": 2.47,
                    "win_count": 330,
                    "total_samples": 13338,
                    "training_loss": 0.763,
                    "safetensor_size_mb": 242,
                    "vram_mb": 380,
                    "badge": "Ultra Fast (4.3x)"
                },
                {
                    "name": "T5-Small(AdamW)",
                    "id": "t5_adamw",
                    "parameters": "60.5M",
                    "param_count": 60506624,
                    "avg_latency_ms": 14.45,
                    "avg_reduction_pct": 37.13,
                    "total_tokens": 801887,
                    "tokens_saved": 473575,
                    "win_rate_pct": 2.65,
                    "win_count": 354,
                    "total_samples": 13338,
                    "training_loss": 1.079,
                    "safetensor_size_mb": 242,
                    "vram_mb": 380,
                    "badge": "Fast Lightweight"
                }
            ],
            "pathway_analytics": {
                "direct_baseline": {
                    "id": "direct_llm",
                    "name": "Pathway 2: Direct (Prompt -> LLM)",
                    "short_name": "Direct LLM Baseline",
                    "total_input_tokens": 1375688,
                    "avg_input_tokens": 103.14,
                    "avg_prefill_latency_ms": 206.28,
                    "slm_latency_ms": 0.0,
                    "total_turnaround_latency_ms": 206.28,
                    "token_reduction_pct": 0.0,
                    "total_cost_usd": 0.2064,
                    "description": "Standard unoptimized prompt passed directly to downstream LLM without pre-processing."
                },
                "pathways": [
                    {
                        "id": "flan_adafactor",
                        "slm_name": "Flan-T5-Base (Adafactor)",
                        "pathway_label": "Prompt -> Flan-T5-Base (Adafactor) -> LLM",
                        "parameters": "247.6M",
                        "optimizer": "Adafactor",
                        "slm_latency_ms": 57.73,
                        "avg_prompt_tokens": 29.37,
                        "total_tokens": 391718,
                        "tokens_saved": 983970,
                        "token_reduction_pct": 71.53,
                        "llm_prefill_ms": 58.74,
                        "total_latency_ms": 116.47,
                        "direct_latency_ms": 206.28,
                        "time_saved_ms": 89.81,
                        "latency_reduction_pct": 43.54,
                        "tournament_win_rate_pct": 84.31,
                        "dual_pathway_win_rate_pct": 56.70,
                        "cost_saved_usd": 0.1476,
                        "cost_reduction_pct": 71.53,
                        "badge": "Top Compression (71.5%)",
                        "speed_vs_direct": "1.77x Faster Turnaround"
                    },
                    {
                        "id": "flan_adamw",
                        "slm_name": "Flan-T5-Base (AdamW)",
                        "pathway_label": "Prompt -> Flan-T5-Base (AdamW) -> LLM",
                        "parameters": "247.6M",
                        "optimizer": "AdamW",
                        "slm_latency_ms": 55.26,
                        "avg_prompt_tokens": 58.44,
                        "total_tokens": 779439,
                        "tokens_saved": 596249,
                        "token_reduction_pct": 43.34,
                        "llm_prefill_ms": 116.88,
                        "total_latency_ms": 172.14,
                        "direct_latency_ms": 206.28,
                        "time_saved_ms": 34.14,
                        "latency_reduction_pct": 16.55,
                        "tournament_win_rate_pct": 10.56,
                        "dual_pathway_win_rate_pct": 40.20,
                        "cost_saved_usd": 0.0894,
                        "cost_reduction_pct": 43.34,
                        "badge": "Balanced Semantics",
                        "speed_vs_direct": "1.20x Faster Turnaround"
                    },
                    {
                        "id": "t5_adafactor",
                        "slm_name": "T5-Small(Adafactor)",
                        "pathway_label": "Prompt -> T5-Small(Adafactor) -> LLM",
                        "parameters": "60.5M",
                        "optimizer": "Adafactor",
                        "slm_latency_ms": 13.39,
                        "avg_prompt_tokens": 59.34,
                        "total_tokens": 791413,
                        "tokens_saved": 484049,
                        "token_reduction_pct": 37.95,
                        "llm_prefill_ms": 118.68,
                        "total_latency_ms": 132.07,
                        "direct_latency_ms": 191.30,
                        "time_saved_ms": 59.23,
                        "latency_reduction_pct": 30.96,
                        "tournament_win_rate_pct": 2.47,
                        "dual_pathway_win_rate_pct": 46.60,
                        "cost_saved_usd": 0.0726,
                        "cost_reduction_pct": 37.95,
                        "badge": "Fastest SLM (13.4ms)",
                        "speed_vs_direct": "1.45x Faster Turnaround"
                    },
                    {
                        "id": "t5_adamw",
                        "slm_name": "T5-Small(AdamW)",
                        "pathway_label": "Prompt -> T5-Small(AdamW) -> LLM",
                        "parameters": "60.5M",
                        "optimizer": "AdamW",
                        "slm_latency_ms": 14.45,
                        "avg_prompt_tokens": 60.12,
                        "total_tokens": 801887,
                        "tokens_saved": 473575,
                        "token_reduction_pct": 37.13,
                        "llm_prefill_ms": 120.24,
                        "total_latency_ms": 134.69,
                        "direct_latency_ms": 191.30,
                        "time_saved_ms": 56.61,
                        "latency_reduction_pct": 29.59,
                        "tournament_win_rate_pct": 2.65,
                        "dual_pathway_win_rate_pct": 45.70,
                        "cost_saved_usd": 0.0710,
                        "cost_reduction_pct": 37.13,
                        "badge": "Compact AdamW",
                        "speed_vs_direct": "1.42x Faster Turnaround"
                    }
                ],
                "benchmarks_charts": {
                    "latency_comparison": {
                        "labels": ["Flan-Adafactor", "Flan-AdamW", "T5-Adafactor", "T5-AdamW"],
                        "direct_latencies": [206.3, 206.3, 191.3, 191.3],
                        "slm_latencies": [57.7, 55.3, 13.4, 14.5],
                        "opt_llm_latencies": [58.7, 116.9, 118.7, 120.2],
                        "total_opt_latencies": [116.5, 172.1, 132.1, 134.7],
                        "time_saved_ms": [89.8, 34.1, 59.2, 56.6]
                    },
                    "token_reduction": {
                        "labels": ["Flan-T5-Base (Adafactor)", "Flan-T5-Base (AdamW)", "T5-Small(Adafactor)", "T5-Small(AdamW)"],
                        "reduction_pcts": [71.53, 43.34, 37.95, 37.13]
                    },
                    "total_tokens_processed": {
                        "labels": ["Direct LLM (Baseline)", "Flan-Adafactor", "Flan-AdamW", "T5-Adafactor", "T5-AdamW"],
                        "tokens": [1375688, 391718, 779439, 791413, 801887]
                    },
                    "slm_standalone_latency": {
                        "labels": ["T5-Small(Adafactor)", "T5-Small(AdamW)", "Flan-T5-Base (AdamW)", "Flan-T5-Base (Adafactor)"],
                        "latencies": [13.39, 14.45, 55.26, 57.73]
                    }
                }
            },
            "models_archived": [
                {
                    "name": "T5-Small (LoRA PEFT)",
                    "id": "t5_lora",
                    "parameters": "60.8M (295K trainable)",
                    "param_count": 60801536,
                    "avg_latency_ms": 36.12,
                    "avg_reduction_pct": 48.65,
                    "win_rate_pct": 19.8,
                    "win_count": 2640,
                    "total_samples": 13338,
                    "training_loss": 1.102,
                    "safetensor_size_mb": 1.19,
                    "vram_mb": 395,
                    "status": "Archived"
                },
                {
                    "name": "T5-Small (Adafactor v1)",
                    "id": "t5_adafactor_1",
                    "parameters": "60.5M",
                    "param_count": 60506624,
                    "avg_latency_ms": 35.50,
                    "avg_reduction_pct": 47.20,
                    "win_rate_pct": 18.5,
                    "win_count": 2467,
                    "total_samples": 1000,
                    "training_loss": 1.047,
                    "safetensor_size_mb": 242,
                    "vram_mb": 380,
                    "status": "Archived (1K pilot)"
                },
                {
                    "name": "T5-Small (AdamW v1)",
                    "id": "t5_adamw_1",
                    "parameters": "60.5M",
                    "param_count": 60506624,
                    "avg_latency_ms": 35.80,
                    "avg_reduction_pct": 46.80,
                    "win_rate_pct": 17.9,
                    "win_count": 2387,
                    "total_samples": 1000,
                    "training_loss": 1.505,
                    "safetensor_size_mb": 242,
                    "vram_mb": 380,
                    "status": "Archived (1K pilot)"
                }
            ],
            "toon_benchmarks": [
                {
                    "schema": "E-Commerce Order Catalog (Uniform Tabular)",
                    "json_tokens": 262,
                    "toon_tokens": 114,
                    "savings_pct": 56.49,
                    "json_chars": 652,
                    "toon_chars": 293
                },
                {
                    "schema": "Server Infrastructure Telemetry (Sensor Array)",
                    "json_tokens": 346,
                    "toon_tokens": 137,
                    "savings_pct": 60.40,
                    "json_chars": 739,
                    "toon_chars": 249
                },
                {
                    "schema": "Security Roles & Access Permissions (Primitive Lists)",
                    "json_tokens": 133,
                    "toon_tokens": 92,
                    "savings_pct": 30.83,
                    "json_chars": 331,
                    "toon_chars": 239
                },
                {
                    "schema": "Hierarchical Cloud Configuration (Nested Dicts)",
                    "json_tokens": 150,
                    "toon_tokens": 96,
                    "savings_pct": 36.00,
                    "json_chars": 338,
                    "toon_chars": 252
                },
                {
                    "schema": "Customer Support Ticket Backlog (Mixed Schema)",
                    "json_tokens": 270,
                    "toon_tokens": 115,
                    "savings_pct": 57.41,
                    "json_chars": 719,
                    "toon_chars": 295
                }
            ],
            "training_convergence": {
                "epochs": [1, 2, 3],
                "flan_adamw_loss": [0.5237, 0.3655, 0.3444],
                "flan_adafactor_loss": [0.5420, 0.3810, 0.3580],
                "t5_adafactor_loss": [1.4210, 0.9850, 0.7630],
                "t5_adamw_loss": [1.8240, 1.3410, 1.0790],
                "t5_lora_loss": [1.9540, 1.4120, 1.1020]
            }
        }

    def _load_live_history(self):
        """Loads previous session logs if available."""
        if os.path.exists(LIVE_LOG_FILE):
            try:
                with open(LIVE_LOG_FILE, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line:
                            self.live_history.append(json.loads(line))
            except Exception as e:
                logger.warning(f"Could not read live log file: {e}")

    def log_evaluation_run(self, entry: Dict[str, Any]):
        """Logs a single user prompt evaluation run."""
        entry["timestamp"] = time.time()
        self.live_history.append(entry)
        try:
            with open(LIVE_LOG_FILE, "a", encoding="utf-8") as f:
                f.write(json.dumps(entry) + "\n")
        except Exception as e:
            logger.error(f"Failed to append to live log file: {e}")

    def get_live_metrics(self) -> Dict[str, Any]:
        """Calculates aggregated performance, token savings, and time optimizations for the active session."""
        total_runs = len(self.live_history)
        if total_runs == 0:
            return {
                "total_runs": 0,
                "total_raw_tokens": 0,
                "total_optimized_tokens": 0,
                "total_tokens_saved": 0,
                "avg_token_savings_pct": 0.0,
                "total_toon_tokens_saved": 0,
                "avg_slm_latency_ms": 0.0,
                "avg_downstream_latency_ms": 0.0,
                "estimated_cost_saved_usd": 0.0,
                "win_rate_pct": 0.0,
                "llm_time_saved_ms_avg": 0.0,
                "history": [],
                "chart_data": {
                    "labels": [],
                    "direct_latencies": [],
                    "opt_latencies": [],
                    "reduction_pcts": [],
                    "tokens_saved_cumulative": [],
                    "models_tested": {}
                }
            }

        total_raw = sum(e.get("raw_tokens", 0) for e in self.live_history)
        total_opt = sum(e.get("optimized_tokens", 0) for e in self.live_history)
        total_saved = max(0, total_raw - total_opt)
        total_toon_saved = sum(e.get("toon_tokens_saved", 0) for e in self.live_history)

        slm_latencies = [e.get("slm_latency_ms", 0.0) for e in self.live_history if e.get("slm_latency_ms")]
        avg_slm_lat = sum(slm_latencies) / len(slm_latencies) if slm_latencies else 0.0

        downstream_latencies = [e.get("downstream_latency_ms", 0.0) for e in self.live_history if e.get("downstream_latency_ms")]
        avg_down_lat = sum(downstream_latencies) / len(downstream_latencies) if downstream_latencies else 0.0

        avg_savings_pct = (total_saved / total_raw * 100.0) if total_raw > 0 else 0.0

        # Win rate calculation (% of runs where Pathway 1 had faster LLM or saved tokens)
        dual_runs = [e for e in self.live_history if e.get("compare_mode") and e.get("comparison")]
        wins = 0
        time_saved_list = []
        for r in dual_runs:
            c = r.get("comparison", {})
            t_saved = c.get("time_saved_ms", 0.0)
            tok_saved = c.get("token_savings", 0)
            time_saved_list.append(t_saved)
            if t_saved > 0 or tok_saved > 0 or r.get("token_savings_pct", 0) > 0:
                wins += 1

        win_rate = (wins / len(dual_runs) * 100.0) if dual_runs else (100.0 if total_saved > 0 else 0.0)
        avg_time_saved = sum(time_saved_list) / len(time_saved_list) if time_saved_list else 0.0

        # Cost savings estimated at $0.15 per 1M input tokens + $0.60 per 1M output tokens saved
        cost_saved = (total_saved + total_toon_saved) * (0.15 / 1_000_000.0)

        # Build live chart series
        labels = []
        direct_lats = []
        opt_lats = []
        red_pcts = []
        cumulative_tokens = []
        cum_sum = 0
        model_stats: Dict[str, List[float]] = {}

        for i, e in enumerate(self.live_history):
            labels.append(f"#{i+1}")
            c = e.get("comparison") or {}
            d_lat = c.get("baseline_latency_ms") or e.get("downstream_latency_ms", 0.0)
            o_lat = (c.get("optimized_latency_ms") or e.get("downstream_latency_ms", 0.0)) + e.get("slm_latency_ms", 0.0)
            direct_lats.append(round(d_lat, 1))
            opt_lats.append(round(o_lat, 1))
            red_pcts.append(round(e.get("token_savings_pct", 0.0), 1))

            prompt_tok_saved = max(0, e.get("raw_tokens", 0) - e.get("optimized_tokens", 0)) + e.get("toon_tokens_saved", 0)
            cum_sum += prompt_tok_saved
            cumulative_tokens.append(cum_sum)

            m_id = e.get("slm_id", "default")
            if m_id not in model_stats:
                model_stats[m_id] = []
            if e.get("slm_latency_ms"):
                model_stats[m_id].append(e.get("slm_latency_ms"))

        models_tested = {m: round(sum(lats) / len(lats), 1) for m, lats in model_stats.items() if lats}

        return {
            "total_runs": total_runs,
            "total_raw_tokens": total_raw,
            "total_optimized_tokens": total_opt,
            "total_tokens_saved": total_saved,
            "avg_token_savings_pct": round(avg_savings_pct, 2),
            "total_toon_tokens_saved": total_toon_saved,
            "avg_slm_latency_ms": round(avg_slm_lat, 2),
            "avg_downstream_latency_ms": round(avg_down_lat, 2),
            "estimated_cost_saved_usd": round(cost_saved, 6),
            "win_rate_pct": round(win_rate, 1),
            "llm_time_saved_ms_avg": round(avg_time_saved, 1),
            "history": self.live_history[-50:],
            "chart_data": {
                "labels": labels,
                "direct_latencies": direct_lats,
                "opt_latencies": opt_lats,
                "reduction_pcts": red_pcts,
                "tokens_saved_cumulative": cumulative_tokens,
                "models_tested": models_tested
            }
        }

    def reset_live_metrics(self):
        """Clears all live evaluation records to start completely fresh."""
        self.live_history = []
        try:
            with open(LIVE_LOG_FILE, "w", encoding="utf-8") as f:
                f.write("")
            logger.info("Live session evaluation log cleared.")
        except Exception as e:
            logger.error(f"Failed to clear live log file: {e}")

    def export_csv(self) -> str:
        """Exports all recorded live evaluation runs into CSV formatted string."""
        import io
        import csv

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "timestamp",
            "slm_id",
            "downstream_provider",
            "downstream_model",
            "raw_tokens",
            "optimized_tokens",
            "prompt_token_savings_pct",
            "slm_latency_ms",
            "direct_llm_latency_ms",
            "opt_llm_latency_ms",
            "llm_time_saved_ms",
            "direct_completion_tokens",
            "opt_completion_tokens",
            "completion_tokens_saved",
            "faster_pathway",
            "raw_prompt_snippet"
        ])
        for e in self.live_history:
            comp = e.get("comparison") or {}
            raw_snip = (e.get("raw_prompt") or "").replace("\n", " ")[:80]
            writer.writerow([
                e.get("timestamp", ""),
                e.get("slm_id", ""),
                e.get("downstream_provider", ""),
                e.get("downstream_model", ""),
                e.get("raw_tokens", 0),
                e.get("optimized_tokens", 0),
                e.get("token_savings_pct", 0.0),
                e.get("slm_latency_ms", 0.0),
                comp.get("baseline_latency_ms", e.get("downstream_latency_ms", 0.0)),
                comp.get("optimized_latency_ms", e.get("downstream_latency_ms", 0.0)),
                comp.get("time_saved_ms", 0.0),
                comp.get("baseline_tokens", 0),
                comp.get("optimized_tokens", e.get("downstream_completion_tokens", 0)),
                comp.get("token_savings", 0),
                comp.get("faster_version", ""),
                raw_snip
            ])
        return output.getvalue()

    def get_presets(self) -> List[Dict[str, Any]]:
        """Returns preset prompts with optional structured data for immediate testing."""
        return [
            {
                "id": "ecommerce_catalog",
                "title": "E-Commerce Orders (TOON Tabular)",
                "category": "TOON Structured Compression",
                "description": "Tabular array of 5 e-commerce orders. Demonstrates 56.5% TOON token compression and inventory summarization.",
                "prompt": "Analyze the provided customer order batch. Identify the highest value purchase, summarize pending fulfillment statuses, and draft an executive shipping alert.",
                "data": [
                    {"id": 101, "product": "Wireless Mechanical Keyboard", "price": 89.99, "qty": 1, "status": "Shipped"},
                    {"id": 102, "product": "Ergonomic Vertical Mouse", "price": 49.50, "qty": 2, "status": "Delivered"},
                    {"id": 103, "product": "USB-C Dual 4K Docking Station", "price": 149.00, "qty": 1, "status": "Processing"},
                    {"id": 104, "product": "Braided Thunderbolt 4 Cable 2m", "price": 29.95, "qty": 3, "status": "Shipped"},
                    {"id": 105, "product": "Aluminum Monitor Riser Stand", "price": 39.99, "qty": 1, "status": "Delivered"}
                ]
            },
            {
                "id": "server_telemetry",
                "title": "Server Telemetry Array (TOON High Compression)",
                "category": "TOON Structured Compression",
                "description": "Sensor and server health telemetry. Demonstrates 60.4% TOON token compression over raw JSON.",
                "prompt": "Inspect the node metrics. Flag nodes exceeding 80% CPU or memory pressure, and advise which workloads require horizontal scaling.",
                "data": [
                    {"node": "worker-01", "cpu_pct": 87.4, "mem_pct": 79.2, "disk_gb": 42.1, "status": "warning"},
                    {"node": "worker-02", "cpu_pct": 34.1, "mem_pct": 45.0, "disk_gb": 12.8, "status": "healthy"},
                    {"node": "worker-03", "cpu_pct": 94.8, "mem_pct": 88.5, "disk_gb": 85.3, "status": "critical"},
                    {"node": "worker-04", "cpu_pct": 21.0, "mem_pct": 33.2, "disk_gb": 10.4, "status": "healthy"}
                ]
            },
            {
                "id": "vague_budget",
                "title": "Travel Budget Planning (Anticipatory Reasoning)",
                "category": "Semantic Optimization",
                "description": "Vague user query rewritten into a structured multi-category breakdown anticipating follow-ups.",
                "prompt": "Tell me how to make a budget for a trip.",
                "data": None
            },
            {
                "id": "financial_amortization",
                "title": "Mutual Fund Amortization (Domain Enrichment)",
                "category": "Semantic Optimization",
                "description": "Domain-specific financial query enriched with accounting standards and yields.",
                "prompt": "Explain what amortization is in reference to mutual fund accounting on fixed income securities.",
                "data": None
            },
            {
                "id": "code_refactor",
                "title": "Python Email Validator (Edge Cases)",
                "category": "Technical Coding",
                "description": "Short code request rewritten with regex constraints, edge cases, and performance criteria.",
                "prompt": "Given a list of strings where each is supposed to be an email, how do I make sure each item is valid and remove duplicates in Python?",
                "data": None
            },
            {
                "id": "legal_indemnity",
                "title": "Contractual Indemnification Clause",
                "category": "Legal & Compliance",
                "description": "Legal contract analysis rewritten to emphasize liability caps and third-party IP clauses.",
                "prompt": "Explain what indemnification means in this vendor agreement and what risks I have.",
                "data": None
            }
        ]
