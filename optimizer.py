import os
import re
from typing import Any, Dict, Optional, Tuple, Union
import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer, AutoModelForCausalLM

from toon_utils import (
    encode_toon,
    extract_and_convert_json_in_text,
    calculate_token_savings
)


class PromptOptimizer:
    def __init__(self, model_name="t5-small", use_mock=True, adapter_path=None):
        self.use_mock = use_mock
        self.model_name = model_name
        if not use_mock:
            self.device = "cuda" if torch.cuda.is_available() else "cpu"
            self.tokenizer = AutoTokenizer.from_pretrained(model_name)
            if "t5" in model_name.lower():
                self.model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
            else:
                self.model = AutoModelForCausalLM.from_pretrained(model_name)
            
            if adapter_path and os.path.exists(adapter_path):
                from peft import PeftModel
                self.model = PeftModel.from_pretrained(self.model, adapter_path)
            
            self.model.to(self.device)
            self.model.eval()
        else:
            self.device = "cpu"

    def _semantic_optimize_text(self, text: str) -> str:
        """Runs the fine-tuned T5/Seq2Seq model to enrich/optimize natural language instructions."""
        text_clean = text.strip()
        if not text_clean:
            return ""

        if self.use_mock:
            return f"Please provide a detailed and highly accurate response to the following query:\n{text_clean}"

        if "flan" in self.model_name.lower():
            input_text = f"Optimize this prompt by anticipating follow-up questions:\n{text_clean}"
        else:
            input_text = f"optimize prompt: {text_clean}"

        inputs = self.tokenizer(input_text, return_tensors="pt", max_length=256, truncation=True).to(self.device)

        with torch.no_grad():
            outputs = self.model.generate(**inputs, max_new_tokens=150)

        return self.tokenizer.decode(outputs[0], skip_special_tokens=True)

    def optimize(
        self,
        raw_prompt: str,
        data: Optional[Union[dict, list]] = None,
        use_toon: bool = True
    ) -> Tuple[str, Optional[Dict[str, Any]]]:
        """
        Performs dual-stage prompt optimization:
        1. Token/Data Optimization via TOON:
           - Compresses structured payloads or embedded JSON in the prompt by 30-60%.
           - Protects tabular data from being truncated or corrupted by model token limits.
        2. Semantic Optimization via Seq2Seq (T5/Flan-T5):
           - Enriches the natural language instruction with clarity and anticipatory follow-ups.

        Returns:
            (final_optimized_prompt, stats_dict_or_None)
        """
        stats: Optional[Dict[str, Any]] = None
        toon_blocks = []

        # 1. Process explicit data argument if passed
        if data is not None and use_toon:
            data_savings = calculate_token_savings(data)
            toon_encoded = data_savings["toon_formatted_sample"]
            toon_blocks.append(f"```toon\n{toon_encoded}\n```")
            stats = {
                "source": "explicit_data",
                "json_char_length": data_savings["json_char_length"],
                "toon_char_length": data_savings["toon_char_length"],
                "saved_tokens": data_savings["tokens_saved"],
                "token_savings_pct": data_savings["token_savings_pct"]
            }

        # 2. Extract and convert embedded JSON blocks within the prompt text
        working_prompt = raw_prompt
        if use_toon:
            converted_prompt, text_stats = extract_and_convert_json_in_text(working_prompt)
            if text_stats:
                working_prompt = converted_prompt
                if stats is None:
                    stats = text_stats
                else:
                    stats["saved_tokens"] += text_stats["saved_tokens"]
                    stats["raw_json_chars"] = stats.get("raw_json_chars", 0) + text_stats["raw_json_chars"]
                    stats["toon_chars"] = stats.get("toon_chars", 0) + text_stats["toon_chars"]

        # 3. Separate embedded ```toon blocks from instructional prose to prevent T5 distortion
        toon_block_matches = list(re.finditer(r"```toon[\s\S]*?```", working_prompt))
        if toon_block_matches:
            # Extract instructional text by removing the toon blocks
            for m in toon_block_matches:
                toon_blocks.append(m.group(0))
            
            instructional_text = re.sub(r"```toon[\s\S]*?```", "", working_prompt).strip()
        else:
            instructional_text = working_prompt.strip()

        # 4. Perform semantic optimization on the instructional query
        if instructional_text:
            optimized_instruction = self._semantic_optimize_text(instructional_text)
        else:
            optimized_instruction = "Analyze and summarize the provided data."

        # 5. Reassemble the final optimized prompt combining TOON context and optimized instruction
        parts = []
        if toon_blocks:
            parts.append("### Structured Data Context (TOON Format):")
            parts.extend(toon_blocks)
            parts.append("\n### Task Instructions:")
            parts.append(optimized_instruction)
            final_prompt = "\n".join(parts)
        else:
            final_prompt = optimized_instruction

        return final_prompt, stats
