"""
LLM Manager: Unified Dispatcher for Downstream Larger Models
------------------------------------------------------------
Interfaces with local Ollama instances (e.g., Llama 3 8B), LM Studio instances
(e.g., DeepSeek-R1-Distill, Llama-3-Groq-8B), and cloud providers (Google Gemini),
with dynamic discovery and A/B benchmark evaluation.
"""

import os
import time
import logging
from typing import Any, Dict, List, Optional, Tuple
import httpx

logger = logging.getLogger(__name__)


class LLMManager:
    """Manages connections, discovery, and generation for downstream LLMs."""

    def __init__(
        self,
        ollama_url: str = "http://localhost:11434",
        lmstudio_url: str = "http://localhost:1234/v1",
        gemini_api_key: Optional[str] = None
    ):
        self.ollama_url = ollama_url.rstrip("/")
        self.lmstudio_url = lmstudio_url.rstrip("/")
        self.gemini_api_key = gemini_api_key or os.getenv("GEMINI_API_KEY", "")
        self.http_timeout = 120.0  # seconds for LLM generation
        self._cached_ollama = None
        self._cached_ollama_time = 0
        self._cached_lmstudio = None
        self._cached_lmstudio_time = 0

    async def check_ollama(self) -> Dict[str, Any]:
        """Checks Ollama server status and retrieves available models (cached for 4s)."""
        now = time.time()
        if self._cached_ollama and (now - self._cached_ollama_time) < 4.0:
            return self._cached_ollama

        try:
            async with httpx.AsyncClient(timeout=1.0) as client:
                res = await client.get(f"{self.ollama_url}/api/tags")
                if res.status_code == 200:
                    data = res.json()
                    models = [m.get("name") for m in data.get("models", []) if m.get("name")]
                    self._cached_ollama = {
                        "online": True,
                        "url": self.ollama_url,
                        "models": models,
                        "count": len(models),
                        "details": data.get("models", [])
                    }
                    self._cached_ollama_time = now
                    return self._cached_ollama
        except Exception as e:
            logger.debug(f"Ollama check failed: {e}")

        self._cached_ollama = {"online": False, "url": self.ollama_url, "models": [], "count": 0}
        self._cached_ollama_time = now
        return self._cached_ollama

    async def check_lmstudio(self) -> Dict[str, Any]:
        """Checks LM Studio server status and retrieves available models (cached for 4s)."""
        now = time.time()
        if self._cached_lmstudio and (now - self._cached_lmstudio_time) < 4.0:
            return self._cached_lmstudio

        urls_to_try = [self.lmstudio_url]
        for url in urls_to_try:
            try:
                async with httpx.AsyncClient(timeout=0.6) as client:
                    res = await client.get(f"{url}/models")
                    if res.status_code == 200:
                        data = res.json()
                        models = [m.get("id") for m in data.get("data", []) if m.get("id")]
                        self._cached_lmstudio = {
                            "online": True,
                            "url": url,
                            "models": models,
                            "count": len(models)
                        }
                        self._cached_lmstudio_time = now
                        return self._cached_lmstudio
            except Exception:
                pass

        self._cached_lmstudio = {"online": False, "url": self.lmstudio_url, "models": [], "count": 0}
        self._cached_lmstudio_time = now
        return self._cached_lmstudio

    def check_gemini(self) -> Dict[str, Any]:
        """Checks if Google Gemini client is configured."""
        has_key = bool(self.gemini_api_key)
        return {
            "online": has_key,
            "models": ["gemini-2.5-flash", "gemini-1.5-pro", "gemini-1.5-flash"] if has_key else [],
            "configured": has_key
        }

    async def get_all_available_models(self) -> Dict[str, Any]:
        """Discovers and catalogs all available downstream models across all providers."""
        import asyncio
        ollama_status, lmstudio_status = await asyncio.gather(
            self.check_ollama(),
            self.check_lmstudio()
        )
        gemini_status = self.check_gemini()

        all_models = []

        # Add Ollama models
        for m in ollama_status["models"]:
            all_models.append({
                "provider": "ollama",
                "id": f"ollama/{m}",
                "model_name": m,
                "display_name": f"Ollama: {m}",
                "online": True,
                "endpoint": self.ollama_url
            })

        # Add LM Studio models
        for m in lmstudio_status["models"]:
            all_models.append({
                "provider": "lmstudio",
                "id": f"lmstudio/{m}",
                "model_name": m,
                "display_name": f"LM Studio: {m}",
                "online": True,
                "endpoint": lmstudio_status["url"]
            })

        # Add Gemini models if enabled
        if gemini_status["online"]:
            for m in gemini_status["models"]:
                all_models.append({
                    "provider": "gemini",
                    "id": f"gemini/{m}",
                    "model_name": m,
                    "display_name": f"Google Gemini: {m}",
                    "online": True,
                    "endpoint": "cloud"
                })

        # Add a "None / Optimize Only" choice
        all_models.append({
            "provider": "none",
            "id": "none/none",
            "model_name": "none",
            "display_name": "Optimize Only (Skip LLM Dispatch)",
            "online": True,
            "endpoint": "local"
        })

        return {
            "providers": {
                "ollama": ollama_status,
                "lmstudio": lmstudio_status,
                "gemini": gemini_status
            },
            "models": all_models
        }

    async def generate_ollama(
        self,
        prompt: str,
        model: str = "llama3:latest",
        system: Optional[str] = None
    ) -> Dict[str, Any]:
        """Dispatches prompt to local Ollama instance."""
        t0 = time.perf_counter()
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.7
            }
        }
        if system:
            payload["system"] = system

        async with httpx.AsyncClient(timeout=self.http_timeout) as client:
            res = await client.post(f"{self.ollama_url}/api/generate", json=payload)
            res.raise_for_status()
            data = res.json()

        latency_ms = (time.perf_counter() - t0) * 1000.0
        response_text = data.get("response", "")
        prompt_tokens = data.get("prompt_eval_count", 0)
        completion_tokens = data.get("eval_count", 0)
        eval_duration_ns = data.get("eval_duration", 0)
        tokens_per_sec = round((completion_tokens / (eval_duration_ns / 1e9)), 2) if eval_duration_ns > 0 else 0.0

        return {
            "provider": "ollama",
            "model": model,
            "response": response_text,
            "latency_ms": round(latency_ms, 2),
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": prompt_tokens + completion_tokens,
            "tokens_per_sec": tokens_per_sec,
            "load_duration_ms": round(data.get("load_duration", 0) / 1e6, 2)
        }

    async def generate_lmstudio(
        self,
        prompt: str,
        model: Optional[str] = None,
        system: Optional[str] = None
    ) -> Dict[str, Any]:
        """Dispatches prompt to local LM Studio OpenAI-compatible endpoint."""
        t0 = time.perf_counter()
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        payload: Dict[str, Any] = {
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 1024
        }
        if model:
            payload["model"] = model

        # Check endpoints
        urls = [self.lmstudio_url, "http://localhost:1238/v1"]
        last_err = None
        for base_url in urls:
            try:
                async with httpx.AsyncClient(timeout=self.http_timeout) as client:
                    res = await client.post(f"{base_url}/chat/completions", json=payload)
                    res.raise_for_status()
                    data = res.json()
                    latency_ms = (time.perf_counter() - t0) * 1000.0
                    choice = data["choices"][0]["message"]["content"]
                    usage = data.get("usage", {})
                    p_tok = usage.get("prompt_tokens", 0)
                    c_tok = usage.get("completion_tokens", 0)
                    speed = round(c_tok / (latency_ms / 1000.0), 2) if latency_ms > 0 else 0.0

                    return {
                        "provider": "lmstudio",
                        "model": model or data.get("model", "lmstudio-model"),
                        "response": choice,
                        "latency_ms": round(latency_ms, 2),
                        "prompt_tokens": p_tok,
                        "completion_tokens": c_tok,
                        "total_tokens": p_tok + c_tok,
                        "tokens_per_sec": speed
                    }
            except Exception as e:
                last_err = e

        raise RuntimeError(f"Failed to communicate with LM Studio: {last_err}")

    async def generate_gemini(
        self,
        prompt: str,
        model: str = "gemini-2.5-flash"
    ) -> Dict[str, Any]:
        """Dispatches prompt to Google Gemini API."""
        if not self.gemini_api_key:
            raise ValueError("GEMINI_API_KEY is not configured.")

        t0 = time.perf_counter()
        from google import genai
        client = genai.Client(api_key=self.gemini_api_key)
        response = client.models.generate_content(
            model=model,
            contents=prompt
        )
        latency_ms = (time.perf_counter() - t0) * 1000.0
        response_text = response.text or ""

        # Rough token approximation for Gemini
        approx_prompt_tokens = max(1, len(prompt) // 4)
        approx_completion_tokens = max(1, len(response_text) // 4)

        return {
            "provider": "gemini",
            "model": model,
            "response": response_text,
            "latency_ms": round(latency_ms, 2),
            "prompt_tokens": approx_prompt_tokens,
            "completion_tokens": approx_completion_tokens,
            "total_tokens": approx_prompt_tokens + approx_completion_tokens,
            "tokens_per_sec": round(approx_completion_tokens / (latency_ms / 1000.0), 2) if latency_ms > 0 else 0.0
        }

    async def dispatch(
        self,
        prompt: str,
        provider: str = "ollama",
        model: str = "llama3:latest",
        system: Optional[str] = None
    ) -> Dict[str, Any]:
        """Generic dispatcher directing request to selected downstream model."""
        provider_clean = provider.lower()

        if provider_clean in ("none", ""):
            return {
                "provider": "none",
                "model": "none",
                "response": "Prompt optimization completed. LLM dispatch skipped.",
                "latency_ms": 0.0,
                "prompt_tokens": 0,
                "completion_tokens": 0,
                "total_tokens": 0,
                "tokens_per_sec": 0.0
            }

        if provider_clean == "ollama":
            return await self.generate_ollama(prompt=prompt, model=model, system=system)
        elif provider_clean == "lmstudio":
            return await self.generate_lmstudio(prompt=prompt, model=model, system=system)
        elif provider_clean == "gemini":
            return await self.generate_gemini(prompt=prompt, model=model)
        else:
            raise ValueError(f"Unknown downstream provider: {provider}")
