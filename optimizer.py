import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer, AutoModelForCausalLM
import os

class PromptOptimizer:
    def __init__(self, model_name="t5-small", use_mock=True, adapter_path=None):
        self.use_mock = use_mock
        if not use_mock:
            self.tokenizer = AutoTokenizer.from_pretrained(model_name)
            if "t5" in model_name.lower():
                self.model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
            else:
                self.model = AutoModelForCausalLM.from_pretrained(model_name)
            
            if adapter_path and os.path.exists(adapter_path):
                from peft import PeftModel
                self.model = PeftModel.from_pretrained(self.model, adapter_path)
            
            self.device = "cuda" if torch.cuda.is_available() else "cpu"
            self.model.to(self.device)
            self.model.eval()

    def optimize(self, raw_prompt: str) -> str:
        if self.use_mock:
            return f"Please provide a detailed and highly accurate response to the following query:\n{raw_prompt}"
        
        # Real inference
        input_text = f"optimize prompt: {raw_prompt}"
        inputs = self.tokenizer(input_text, return_tensors="pt").to(self.device)
        
        with torch.no_grad():
            outputs = self.model.generate(**inputs, max_new_tokens=100)
            
        optimized_prompt = self.tokenizer.decode(outputs[0], skip_special_tokens=True)
        return optimized_prompt
