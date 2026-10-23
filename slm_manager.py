"""
SLM Manager: Unified Loader, Tokenizer, and Inference Engine for Fine-Tuned SLMs
--------------------------------------------------------------------------------
Manages loading, caching, device allocation (CUDA/CPU), token counting, and prompt
optimization across all trained SLM checkpoints and architectures.
"""

import os
import re
import time
import logging
from typing import Any, Dict, List, Optional, Tuple, Union
import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

from toon_utils import (
    encode_toon,
    extract_and_convert_json_in_text,
    calculate_token_savings
)

logger = logging.getLogger(__name__)

# Registry of active production SLMs (The 4 core models + system baselines)
MODEL_REGISTRY = {
    "flan_adamw": {
        "id": "flan_adamw",
        "name": "Flan-T5-Base (AdamW)",
        "path": "./optimizer_flan_adamw",
        "base_model": "google/flan-t5-base",
        "architecture": "Seq2Seq Transformer (Flan-T5)",
        "params": 247577856,
        "trainable_params": 247577856,
        "trainable_pct": 100.0,
        "optimizer": "AdamW (lr=5e-5)",
        "epochs": 3,
        "steps": 49851,
        "dataset": "Datasets/agentlans_optimized_pairs.jsonl (66.5K pairs)",
        "prompt_prefix": "Optimize this prompt by anticipating follow-up questions:\n",
        "disk_size_mb": 990,
        "is_lora": False,
        "recommended": True,
        "description": "Native full fine-tune with AdamW on 66.5K anticipatory pairs. Highest win rate (76.3%) and semantic quality."
    },
    "flan_adafactor": {
        "id": "flan_adafactor",
        "name": "Flan-T5-Base (Adafactor)",
        "path": "./optimizer_flan_adafactor" if os.path.exists("./optimizer_flan_adafactor") else "./archive_flan_t5/optimizer_v3_flan_adafactor",
        "base_model": "google/flan-t5-base",
        "architecture": "Seq2Seq Transformer (Flan-T5)",
        "params": 247577856,
        "trainable_params": 247577856,
        "trainable_pct": 100.0,
        "optimizer": "Adafactor (lr=1e-3)",
        "epochs": 3,
        "steps": 49851,
        "dataset": "Datasets/agentlans_optimized_pairs.jsonl (66.5K pairs)",
        "prompt_prefix": "Optimize this prompt by anticipating follow-up questions:\n",
        "disk_size_mb": 990,
        "is_lora": False,
        "recommended": False,
        "description": "Native full fine-tune with Adafactor on 66.5K pairs. Memory-efficient gradient factorization."
    },
    "t5_adafactor": {
        "id": "t5_adafactor",
        "name": "T5-Small(Adafactor)",
        "path": "./optimizer_t5_adafactor" if os.path.exists("./optimizer_t5_adafactor") else "./archive_v1_t5/optimizer_full_adafactor_2",
        "base_model": "t5-small",
        "architecture": "Seq2Seq Transformer (T5-Small)",
        "params": 60506624,
        "trainable_params": 60506624,
        "trainable_pct": 100.0,
        "optimizer": "Adafactor (lr=1e-3)",
        "epochs": 3,
        "steps": 99702,
        "dataset": "Datasets/agentlans_optimized_pairs.jsonl (66.5K pairs)",
        "prompt_prefix": "optimize prompt: ",
        "disk_size_mb": 242,
        "is_lora": False,
        "recommended": False,
        "description": "T5-Small fine-tuned on full dataset with Adafactor. Ultra-low latency (~35ms on GPU)."
    },
    "t5_adamw": {
        "id": "t5_adamw",
        "name": "T5-Small(AdamW)",
        "path": "./optimizer_t5_adamw" if os.path.exists("./optimizer_t5_adamw") else "./archive_v1_t5/optimizer_full",
        "base_model": "t5-small",
        "architecture": "Seq2Seq Transformer (T5-Small)",
        "params": 60506624,
        "trainable_params": 60506624,
        "trainable_pct": 100.0,
        "optimizer": "AdamW (lr=5e-5)",
        "epochs": 3,
        "steps": 99702,
        "dataset": "Datasets/agentlans_optimized_pairs.jsonl (66.5K pairs)",
        "prompt_prefix": "optimize prompt: ",
        "disk_size_mb": 242,
        "is_lora": False,
        "recommended": False,
        "description": "Full parameter update on T5-Small with AdamW on 66.5K pairs. Ultra-low latency (~35ms on GPU)."
    },
    "bypass": {
        "id": "bypass",
        "name": "Direct Bypass (No SLM Optimization)",
        "path": "",
        "base_model": "None",
        "architecture": "Baseline Passthrough",
        "params": 0,
        "trainable_params": 0,
        "trainable_pct": 0.0,
        "optimizer": "None",
        "epochs": 0,
        "steps": 0,
        "dataset": "None",
        "prompt_prefix": "",
        "disk_size_mb": 0,
        "is_lora": False,
        "recommended": False,
        "description": "Passes the raw unoptimized prompt directly to downstream LLMs. Serves as baseline for A/B comparison."
    },
    "mock": {
        "id": "mock",
        "name": "Mock / Heuristic Optimizer",
        "path": "",
        "base_model": "Heuristic Rule-Engine",
        "architecture": "Rule-Based Mock",
        "params": 0,
        "trainable_params": 0,
        "trainable_pct": 0.0,
        "optimizer": "None",
        "epochs": 0,
        "steps": 0,
        "dataset": "None",
        "prompt_prefix": "",
        "disk_size_mb": 0,
        "is_lora": False,
        "recommended": False,
        "description": "Instant rule-based optimizer for ultra-fast local testing without loading neural weights."
    }
}

# Historical archived models preserved for benchmark reproducibility
ARCHIVED_MODEL_REGISTRY = {
    "t5_lora": {
        "id": "t5_lora",
        "name": "T5-Small (LoRA PEFT) [Archived]",
        "path": "./archive_v1_t5/optimizer_lora",
        "base_model": "t5-small",
        "architecture": "Seq2Seq + LoRA (r=8, alpha=32)",
        "params": 60801536,
        "trainable_params": 294912,
        "trainable_pct": 0.48,
        "optimizer": "AdamW (lr=1e-3)",
        "epochs": 3,
        "steps": 1500,
        "dataset": "Datasets/prompt1000.jsonl (1K pairs)",
        "prompt_prefix": "optimize prompt: ",
        "disk_size_mb": 1.2,
        "is_lora": True,
        "recommended": False,
        "description": "Archived initial LoRA PEFT experiment updating only 0.48% of parameters. Lightweight adapter (1.19MB)."
    },
    "t5_adafactor_1": {
        "id": "t5_adafactor_1",
        "name": "T5-Small (Adafactor v1) [Archived]",
        "path": "./archive_v1_t5/optimizer_full_adafactor",
        "base_model": "t5-small",
        "architecture": "Seq2Seq Transformer (T5-Small)",
        "params": 60506624,
        "trainable_params": 60506624,
        "trainable_pct": 100.0,
        "optimizer": "Adafactor (lr=1e-3)",
        "epochs": 3,
        "steps": 1500,
        "dataset": "Datasets/prompt1000.jsonl (1K pairs)",
        "prompt_prefix": "optimize prompt: ",
        "disk_size_mb": 242,
        "is_lora": False,
        "recommended": False,
        "description": "Archived first iteration of T5-Small trained with Adafactor on 1,000 pairs."
    },
    "t5_adamw_1": {
        "id": "t5_adamw_1",
        "name": "T5-Small (AdamW v1) [Archived]",
        "path": "./archive_v1_t5/optimizer_full",
        "base_model": "t5-small",
        "architecture": "Seq2Seq Transformer (T5-Small)",
        "params": 60506624,
        "trainable_params": 60506624,
        "trainable_pct": 100.0,
        "optimizer": "AdamW (lr=5e-5)",
        "epochs": 3,
        "steps": 1500,
        "dataset": "Datasets/prompt1000.jsonl (1K pairs)",
        "prompt_prefix": "optimize prompt: ",
        "disk_size_mb": 242,
        "is_lora": False,
        "recommended": False,
        "description": "Archived initial AdamW full fine-tune on 1,000 prompt engineering pairs."
    }
}

# Aliases for backward compatibility
MODEL_ALIASES = {
    "t5_adafactor_2": "t5_adafactor",
    "t5_full_adamw": "t5_adamw",
    "flan_t5_adamw": "flan_adamw",
    "flan_t5_adafactor": "flan_adafactor"
}


class SLMManager:
    """Manages SLM model loading, device allocation, caching, and prompt optimization."""

    def __init__(self, default_model: str = "flan_adamw", prefer_cuda: bool = True):
        self.device = "cuda" if prefer_cuda and torch.cuda.is_available() else "cpu"
        self.default_model_id = default_model
        self.current_model_id: Optional[str] = None
        self.current_model = None
        self.current_tokenizer = None
        self.cached_tokenizers: Dict[str, Any] = {}

    def get_available_models(self, include_archived: bool = False) -> List[Dict[str, Any]]:
        """Returns metadata for all registered SLM models including local availability."""
        models = []
        registry = dict(MODEL_REGISTRY)
        if include_archived:
            registry.update(ARCHIVED_MODEL_REGISTRY)

        for mid, meta in registry.items():
            item = dict(meta)
            if mid in ("bypass", "mock"):
                item["available_on_disk"] = True
            else:
                item["available_on_disk"] = os.path.exists(meta["path"])
            item["is_loaded"] = (self.current_model_id == mid)
            models.append(item)
        return models

    def load_model(self, model_id: str) -> bool:
        """Loads the specified SLM model onto the active device, unloading any previous model."""
        model_id = MODEL_ALIASES.get(model_id, model_id)
        if model_id not in MODEL_REGISTRY and model_id not in ARCHIVED_MODEL_REGISTRY:
            logger.warning(f"Requested unknown SLM model_id: {model_id}. Falling back to mock.")
            model_id = "mock"

        if model_id in ("bypass", "mock"):
            self.current_model_id = model_id
            return True

        if self.current_model_id == model_id and self.current_model is not None:
            # Already active in memory
            return True

        meta = MODEL_REGISTRY.get(model_id) or ARCHIVED_MODEL_REGISTRY.get(model_id)
        model_path = meta["path"]

        if not os.path.exists(model_path):
            logger.error(f"Model path {model_path} does not exist on disk.")
            return False

        logger.info(f"Loading SLM model [{model_id}] from {model_path} to {self.device}...")

        # Free previous model memory
        if self.current_model is not None:
            del self.current_model
            self.current_model = None
            if torch.cuda.is_available():
                torch.cuda.empty_cache()

        try:
            # Load tokenizer
            if model_id in self.cached_tokenizers:
                self.current_tokenizer = self.cached_tokenizers[model_id]
            else:
                tok_path = model_path if os.path.exists(os.path.join(model_path, "tokenizer.json")) else meta["base_model"]
                self.current_tokenizer = AutoTokenizer.from_pretrained(tok_path)
                self.cached_tokenizers[model_id] = self.current_tokenizer

            # Load model weights
            if meta.get("is_lora", False):
                from peft import PeftModel
                base_m = AutoModelForSeq2SeqLM.from_pretrained(meta["base_model"])
                self.current_model = PeftModel.from_pretrained(base_m, model_path)
            else:
                self.current_model = AutoModelForSeq2SeqLM.from_pretrained(model_path)

            self.current_model.to(self.device)
            self.current_model.eval()
            self.current_model_id = model_id
            logger.info(f"Successfully loaded [{model_id}] onto {self.device}.")
            return True

        except Exception as e:
            logger.error(f"Failed to load model {model_id}: {e}", exc_info=True)
            self.current_model = None
            self.current_model_id = "mock"
            return False

    def count_tokens(self, text: str, model_id: Optional[str] = None) -> int:
        """Counts tokens using the model tokenizer or fallback heuristic."""
        if not text:
            return 0

        target_id = MODEL_ALIASES.get(model_id, model_id) if model_id else (self.current_model_id or "flan_adamw")
        tok = self.cached_tokenizers.get(target_id) or self.current_tokenizer

        if tok is not None:
            try:
                return len(tok.encode(text, truncation=False))
            except Exception:
                pass

        # Fallback word / char heuristic
        words = text.split()
        return max(1, int(len(words) * 1.3))

    def optimize_instruction(
        self,
        instruction_text: str,
        model_id: str,
        max_new_tokens: int = 150
    ) -> Tuple[str, float]:
        """
        Runs semantic prompt rewriting through the chosen SLM.
        Returns: (rewritten_text, latency_ms)
        """
        model_id = MODEL_ALIASES.get(model_id, model_id)
        text_clean = instruction_text.strip()
        if not text_clean:
            return "", 0.0

        if model_id == "bypass":
            return text_clean, 0.0

        if model_id == "mock":
            t0 = time.perf_counter()
            rewritten = (
                f"Please provide a comprehensive, highly accurate, and step-by-step response to the following query:\n"
                f"{text_clean}\n"
                f"Anticipate key considerations, prerequisites, and common follow-up edge cases."
            )
            latency_ms = (time.perf_counter() - t0) * 1000.0
            return rewritten, latency_ms

        # Ensure model is loaded
        if self.current_model_id != model_id:
            loaded = self.load_model(model_id)
            if not loaded or self.current_model is None:
                return self.optimize_instruction(instruction_text, "mock", max_new_tokens)

        meta = MODEL_REGISTRY.get(model_id) or ARCHIVED_MODEL_REGISTRY.get(model_id, {})
        prefix = meta.get("prompt_prefix", "optimize prompt: ")
        input_text = f"{prefix}{text_clean}"

        t0 = time.perf_counter()
        inputs = self.current_tokenizer(
            input_text,
            return_tensors="pt",
            max_length=256,
            truncation=True
        ).to(self.device)

        with torch.no_grad():
            outputs = self.current_model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=False
            )

        rewritten = self.current_tokenizer.decode(outputs[0], skip_special_tokens=True)
        latency_ms = (time.perf_counter() - t0) * 1000.0

        return rewritten, latency_ms

    def optimize_pipeline(
        self,
        raw_prompt: str,
        model_id: str = "flan_adamw",
        data: Optional[Union[dict, list]] = None,
        use_toon: bool = True,
        max_new_tokens: int = 150
    ) -> Dict[str, Any]:
        """
        Executes the dual-stage optimization pipeline:
        Stage 1: TOON token compression for structured data/JSON payloads
        Stage 2: SLM semantic enrichment for instructions

        Returns a detailed telemetry dictionary.
        """
        model_id = MODEL_ALIASES.get(model_id, model_id)
        t_pipeline_start = time.perf_counter()
        stats: Optional[Dict[str, Any]] = None
        toon_blocks = []
        toon_tokens_saved = 0

        # Stage 1A: Process explicit data payload
        if data is not None and use_toon:
            data_savings = calculate_token_savings(data)
            toon_encoded = data_savings["toon_formatted_sample"]
            toon_blocks.append(f"```toon\n{toon_encoded}\n```")
            toon_tokens_saved += data_savings["tokens_saved"]
            stats = {
                "source": "explicit_data",
                "json_char_length": data_savings["json_char_length"],
                "toon_char_length": data_savings["toon_char_length"],
                "json_tokens": data_savings["json_tokens"],
                "toon_tokens": data_savings["toon_tokens"],
                "saved_tokens": data_savings["tokens_saved"],
                "token_savings_pct": data_savings["token_savings_pct"]
            }

        # Stage 1B: Extract and convert embedded JSON in prompt text
        working_prompt = raw_prompt
        if use_toon:
            converted_prompt, text_stats = extract_and_convert_json_in_text(working_prompt)
            if text_stats:
                working_prompt = converted_prompt
                toon_tokens_saved += text_stats["saved_tokens"]
                if stats is None:
                    stats = text_stats
                else:
                    stats["saved_tokens"] += text_stats["saved_tokens"]
                    stats["raw_json_chars"] = stats.get("raw_json_chars", 0) + text_stats.get("raw_json_chars", 0)
                    stats["toon_chars"] = stats.get("toon_chars", 0) + text_stats.get("toon_chars", 0)
                    stats["approx_json_tokens"] = stats.get("approx_json_tokens", 0) + text_stats.get("approx_json_tokens", 0)
                    stats["approx_toon_tokens"] = stats.get("approx_toon_tokens", 0) + text_stats.get("approx_toon_tokens", 0)

        # Separate embedded ```toon blocks from instructional prose to protect SLM receptive field
        toon_matches = list(re.finditer(r"```toon[\s\S]*?```", working_prompt))
        if toon_matches:
            for m in toon_matches:
                toon_blocks.append(m.group(0))
            instructional_text = re.sub(r"```toon[\s\S]*?```", "", working_prompt).strip()
        else:
            instructional_text = working_prompt.strip()

        # Stage 2: Semantic optimization with SLM
        slm_start = time.perf_counter()
        if instructional_text:
            rewritten_instruction, slm_latency_ms = self.optimize_instruction(
                instructional_text,
                model_id=model_id,
                max_new_tokens=max_new_tokens
            )
        else:
            rewritten_instruction = "Analyze and summarize the provided data."
            slm_latency_ms = 0.0

        # Reassemble the final prompt
        final_parts = []
        if toon_blocks:
            final_parts.append("### Structured Data Context (TOON Format):")
            final_parts.extend(toon_blocks)
            final_parts.append("\n### Task Instructions:")
            final_parts.append(rewritten_instruction)
            final_optimized_prompt = "\n".join(final_parts)
        else:
            final_optimized_prompt = rewritten_instruction

        total_pipeline_ms = (time.perf_counter() - t_pipeline_start) * 1000.0

        # Calculate exact token counts
        raw_tokens = self.count_tokens(raw_prompt, model_id)
        optimized_tokens = self.count_tokens(final_optimized_prompt, model_id)

        # Net token reduction / delta
        token_delta = raw_tokens - optimized_tokens
        reduction_pct = round(((raw_tokens - optimized_tokens) / raw_tokens) * 100.0, 2) if raw_tokens > 0 else 0.0

        return {
            "raw_prompt": raw_prompt,
            "optimized_prompt": final_optimized_prompt,
            "instruction_rewritten": rewritten_instruction,
            "model_id": model_id,
            "model_meta": MODEL_REGISTRY.get(model_id, {}),
            "raw_tokens": raw_tokens,
            "optimized_tokens": optimized_tokens,
            "token_delta": token_delta,
            "reduction_pct": reduction_pct,
            "slm_latency_ms": round(slm_latency_ms, 2),
            "total_pipeline_ms": round(total_pipeline_ms, 2),
            "toon_stats": stats,
            "toon_tokens_saved": toon_tokens_saved,
            "device": self.device
        }
