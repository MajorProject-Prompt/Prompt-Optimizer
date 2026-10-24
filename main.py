"""
Prompt Optimization & SLM Evaluation Hub (FastAPI + ChatUI + Live Telemetry)
----------------------------------------------------------------------------
Dual-stage prompt optimization (TOON token compression + Seq2Seq SLM enrichment)
integrated with Ollama / LM Studio downstream models, interactive Multi-SLM Arena,
and empirical performance benchmarking dashboard.
"""

import os
import time
import logging
from typing import Any, Dict, List, Optional, Union
import torch
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse, Response
from pydantic import BaseModel, Field
from google import genai

from optimizer import PromptOptimizer
from slm_manager import SLMManager, MODEL_REGISTRY
from llm_manager import LLMManager
from eval_store import EvaluationStore

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="SLM Prompt Optimization & LLM Evaluation Hub",
    description="Dual-stage prompt optimization (TOON + Fine-Tuned SLMs) with Ollama/LM Studio dispatch and performance analytics.",
    version="3.0.0"
)

# Initialize GenAI Client (optional fallback)
gemini_key = os.getenv("GEMINI_API_KEY")
try:
    if gemini_key:
        client = genai.Client(api_key=gemini_key)
    else:
        client = None
except Exception as e:
    logger.warning(f"GenAI client not initialized: {e}")
    client = None

# Core Managers
slm_manager = SLMManager(default_model="flan_adamw", prefer_cuda=True)
llm_manager = LLMManager(
    ollama_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
    lmstudio_url=os.getenv("LMSTUDIO_URL", "http://localhost:1234/v1"),
    gemini_api_key=gemini_key
)
eval_store = EvaluationStore()

# Lazy Optimizer Proxy for instantaneous startup and backwards compatibility with test suite
use_mock_env = os.getenv("USE_MOCK_OPTIMIZER", "false").lower() in ("1", "true", "yes")

class LazyOptimizerProxy:
    def __init__(self):
        self._inst = None
        self.use_mock = use_mock_env

    @property
    def instance(self):
        if self._inst is None:
            if self.use_mock or use_mock_env:
                self._inst = PromptOptimizer(use_mock=True)
            else:
                local_flan = "./optimizer_flan_adamw"
                local_lora = "./archive_v1_t5/optimizer_lora"
                if os.path.exists(local_flan):
                    m_name = local_flan
                    ad_path = None
                elif os.path.exists(local_lora):
                    m_name = "t5-small"
                    ad_path = local_lora
                else:
                    m_name = "t5-small"
                    ad_path = None
                try:
                    self._inst = PromptOptimizer(model_name=m_name, use_mock=False, adapter_path=ad_path)
                except Exception as e:
                    logger.warning(f"Fallback to mock PromptOptimizer: {e}")
                    self._inst = PromptOptimizer(use_mock=True)
        return self._inst

    def optimize(self, *args, **kwargs):
        if self.use_mock:
            return PromptOptimizer(use_mock=True).optimize(*args, **kwargs)
        return self.instance.optimize(*args, **kwargs)

optimizer = LazyOptimizerProxy()


# --------------------------------------------------------------------------
# Request & Response Schemas
# --------------------------------------------------------------------------

class PromptRequest(BaseModel):
    prompt: str = Field(..., description="Natural language prompt, optionally containing JSON blocks.")
    data: Optional[Union[Dict[str, Any], list]] = Field(None, description="Optional structured data to compress using TOON.")
    use_toon: bool = Field(True, description="Enable TOON format compression for structured data.")


class OptimizeOnlyResponse(BaseModel):
    raw_prompt: str
    optimized_prompt: str
    token_savings_pct: Optional[float] = None
    stats: Optional[Dict[str, Any]] = None


class PromptResponse(BaseModel):
    raw_prompt: str
    optimized_prompt: str
    response: str
    token_savings_pct: Optional[float] = None
    stats: Optional[Dict[str, Any]] = None


class PipelineRequest(BaseModel):
    prompt: str = Field(..., description="Input prompt for optimization and dispatch")
    slm_id: str = Field("flan_adamw", description="SLM model identifier")
    downstream_provider: str = Field("ollama", description="Downstream provider: ollama, lmstudio, gemini, none")
    downstream_model: str = Field("llama3:latest", description="Target model name")
    data: Optional[Union[Dict[str, Any], list]] = None
    use_toon: bool = True
    compare_mode: bool = True  # True by default: Evaluates both Pathway 1 (Prompt -> SLM -> LLM) and Pathway 2 (Prompt -> LLM)
    max_new_tokens: int = 150
    temperature: float = 0.7


class ArenaRequest(BaseModel):
    prompt: str = Field(..., description="Prompt to evaluate across multiple SLMs")
    model_ids: List[str] = Field(default_factory=lambda: ["flan_adamw", "flan_adafactor", "t5_adafactor", "t5_adamw"])
    max_new_tokens: int = 150


class SettingsUpdate(BaseModel):
    ollama_url: Optional[str] = None
    lmstudio_url: Optional[str] = None
    gemini_api_key: Optional[str] = None


# --------------------------------------------------------------------------
# Web Frontend Route
# --------------------------------------------------------------------------

static_dir = os.path.join(os.path.dirname(__file__), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir, exist_ok=True)

app.mount("/static", StaticFiles(directory=static_dir), name="static")


@app.get("/", response_class=HTMLResponse)
async def serve_index():
    index_path = os.path.join(static_dir, "index.html")
    if os.path.exists(index_path):
        with open(index_path, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    return HTMLResponse("<h1>SLM Prompt Optimizer UI Loading...</h1>")


# --------------------------------------------------------------------------
# API Endpoints
# --------------------------------------------------------------------------

@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/api/status")
async def get_system_status():
    """Returns runtime telemetry for GPU, active SLM, and downstream providers."""
    cuda_available = torch.cuda.is_available()
    gpu_name = torch.cuda.get_device_name(0) if cuda_available else "CPU Only"
    vram_alloc_mb = round(torch.cuda.memory_allocated(0) / (1024 * 1024), 2) if cuda_available else 0
    vram_res_mb = round(torch.cuda.memory_reserved(0) / (1024 * 1024), 2) if cuda_available else 0

    import asyncio
    ollama_info, lmstudio_info = await asyncio.gather(
        llm_manager.check_ollama(),
        llm_manager.check_lmstudio()
    )
    gemini_info = llm_manager.check_gemini()

    return {
        "status": "online",
        "device": slm_manager.device,
        "cuda_available": cuda_available,
        "gpu_name": gpu_name,
        "vram_allocated_mb": vram_alloc_mb,
        "vram_reserved_mb": vram_res_mb,
        "active_slm": slm_manager.current_model_id or "flan_adamw (ready)",
        "providers": {
            "ollama": ollama_info,
            "lmstudio": lmstudio_info,
            "gemini": gemini_info
        }
    }


@app.get("/api/slms")
def list_slms():
    """Returns the list of all registered fine-tuned SLM models and their status."""
    return slm_manager.get_available_models()


@app.get("/api/downstream-models")
async def list_downstream_models():
    """Discovers downstream models from local Ollama and LM Studio endpoints."""
    return await llm_manager.get_all_available_models()


@app.post("/api/pipeline")
async def run_chat_pipeline(req: PipelineRequest):
    """
    Executes the dual-pathway evaluation pipeline:
    Pathway 1: Prompt -> SLM (Optimization & TOON) -> Downstream LLM
    Pathway 2: Prompt -> Downstream LLM (Direct Baseline)
    Returns side-by-side responses and comprehensive comparative metrics.
    """
    if not req.prompt and req.data is None:
        raise HTTPException(status_code=400, detail="Prompt or structured data must be provided")

    # Step 1: Pathway 1 SLM Optimization (TOON Compression + Semantic Rewriting)
    opt_result = slm_manager.optimize_pipeline(
        raw_prompt=req.prompt,
        model_id=req.slm_id,
        data=req.data,
        use_toon=req.use_toon,
        max_new_tokens=req.max_new_tokens
    )

    optimized_prompt = opt_result["optimized_prompt"]

    # Step 2: Pathway 1 Downstream LLM Dispatch (Optimized Prompt -> LLM)
    downstream_result = await llm_manager.dispatch(
        prompt=optimized_prompt,
        provider=req.downstream_provider,
        model=req.downstream_model
    )

    # Step 3: Pathway 2 Direct Dispatch (Raw Prompt -> LLM Baseline)
    baseline_result = None
    comparison_stats = None
    if req.compare_mode and req.downstream_provider.lower() != "none":
        try:
            # If structured data was provided, include JSON block in raw prompt for baseline fairness
            if req.data is not None:
                import json
                raw_full = f"{req.prompt}\n\n```json\n{json.dumps(req.data, indent=2)}\n```"
            else:
                raw_full = req.prompt

            baseline_result = await llm_manager.dispatch(
                prompt=raw_full,
                provider=req.downstream_provider,
                model=req.downstream_model
            )

            # Compute detailed comparative metrics
            raw_lat = baseline_result.get("latency_ms", 0.0)
            opt_lat = downstream_result.get("latency_ms", 0.0)
            slm_lat = opt_result["slm_latency_ms"]

            total_opt_time = round(slm_lat + opt_lat, 2)
            llm_time_saved = round(raw_lat - opt_lat, 2)
            total_time_saved = round(raw_lat - total_opt_time, 2)

            raw_compl_tok = baseline_result.get("completion_tokens", 0)
            opt_compl_tok = downstream_result.get("completion_tokens", 0)
            completion_tokens_diff = raw_compl_tok - opt_compl_tok

            prompt_tokens_diff = opt_result["raw_tokens"] - opt_result["optimized_tokens"]
            net_tokens_saved = (opt_result["raw_tokens"] + raw_compl_tok) - (opt_result["optimized_tokens"] + opt_compl_tok)
            cost_savings = net_tokens_saved * (0.15 / 1_000_000.0)

            comparison_stats = {
                "baseline_latency_ms": raw_lat,
                "optimized_latency_ms": opt_lat,
                "slm_latency_ms": slm_lat,
                "time_saved_ms": llm_time_saved,
                "total_time_saved_ms": total_time_saved,
                "baseline_tokens": raw_compl_tok,
                "optimized_tokens": opt_compl_tok,
                "token_savings": completion_tokens_diff,
                "prompt_tokens_diff": prompt_tokens_diff,
                "net_tokens_saved": net_tokens_saved,
                "estimated_cost_saved_usd": round(cost_savings, 6),
                "faster_version": "optimized" if llm_time_saved > 0 else "baseline",
                "faster_total": "optimized" if total_time_saved > 0 else "baseline",
                "summary_verdict": (
                    f"⚡ Pathway 1 (SLM -> LLM) saved {llm_time_saved:.1f}ms on LLM generation"
                    if llm_time_saved > 0 else
                    f"🎯 Pathway 1 (SLM -> LLM) enriched prompt with structured domain context"
                )
            }
        except Exception as e:
            logger.warning(f"Baseline comparison failed: {e}")

    # Build Structured Pathway Telemetry
    pathway_slm_llm = {
        "name": "Pathway 1: Optimized (Prompt -> SLM -> LLM)",
        "slm_id": req.slm_id,
        "slm_name": opt_result.get("model_meta", {}).get("name", req.slm_id),
        "raw_prompt": req.prompt,
        "optimized_prompt": optimized_prompt,
        "raw_tokens": opt_result["raw_tokens"],
        "optimized_tokens": opt_result["optimized_tokens"],
        "token_reduction_pct": opt_result["reduction_pct"],
        "slm_latency_ms": opt_result["slm_latency_ms"],
        "response": downstream_result.get("response", ""),
        "llm_latency_ms": downstream_result.get("latency_ms", 0.0),
        "completion_tokens": downstream_result.get("completion_tokens", 0),
        "tokens_per_sec": downstream_result.get("tokens_per_sec", 0.0),
        "total_turnaround_ms": round(opt_result["slm_latency_ms"] + downstream_result.get("latency_ms", 0.0), 2),
        "toon_stats": opt_result.get("toon_stats")
    }

    pathway_direct = None
    if baseline_result is not None:
        pathway_direct = {
            "name": "Pathway 2: Direct (Prompt -> LLM)",
            "prompt": req.prompt,
            "prompt_tokens": opt_result["raw_tokens"],
            "response": baseline_result.get("response", ""),
            "llm_latency_ms": baseline_result.get("latency_ms", 0.0),
            "completion_tokens": baseline_result.get("completion_tokens", 0),
            "tokens_per_sec": baseline_result.get("tokens_per_sec", 0.0),
            "total_turnaround_ms": baseline_result.get("latency_ms", 0.0)
        }

    # Log to evaluation store
    log_entry = {
        "raw_prompt": req.prompt,
        "slm_id": req.slm_id,
        "raw_tokens": opt_result["raw_tokens"],
        "optimized_tokens": opt_result["optimized_tokens"],
        "token_savings_pct": opt_result["reduction_pct"],
        "slm_latency_ms": opt_result["slm_latency_ms"],
        "toon_tokens_saved": opt_result["toon_tokens_saved"],
        "downstream_provider": req.downstream_provider,
        "downstream_model": req.downstream_model,
        "downstream_latency_ms": downstream_result.get("latency_ms", 0.0),
        "downstream_completion_tokens": downstream_result.get("completion_tokens", 0),
        "compare_mode": req.compare_mode,
        "comparison": comparison_stats
    }
    eval_store.log_evaluation_run(log_entry)

    return {
        "pathway_slm_llm": pathway_slm_llm,
        "pathway_direct": pathway_direct,
        "metrics": comparison_stats,
        "optimization": opt_result,
        "downstream": downstream_result,
        "baseline": baseline_result,
        "comparison": comparison_stats
    }


@app.get("/api/metrics/export-csv")
def export_evaluation_metrics_csv():
    """Exports live evaluation metrics as a downloadable CSV."""
    csv_data = eval_store.export_csv()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=slm_evaluation_metrics.csv"}
    )


@app.post("/api/metrics/reset")
def reset_evaluation_metrics():
    """Clears all live session analytics and logs to start fresh."""
    eval_store.reset_live_metrics()
    return {"status": "cleared", "total_runs": 0}


@app.post("/api/arena")
def run_slm_arena(req: ArenaRequest):
    """
    Head-to-head tournament: Runs the prompt across multiple selected SLMs,
    comparing rewritten prompt outputs, token compression, and inference latency.
    """
    if not req.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt cannot be empty for arena evaluation")

    results = []
    raw_tokens = slm_manager.count_tokens(req.prompt)

    for mid in req.model_ids:
        if mid not in MODEL_REGISTRY:
            continue

        try:
            res = slm_manager.optimize_pipeline(
                raw_prompt=req.prompt,
                model_id=mid,
                use_toon=False,
                max_new_tokens=req.max_new_tokens
            )
            meta = MODEL_REGISTRY.get(mid, {})
            results.append({
                "model_id": mid,
                "model_name": meta.get("name", mid),
                "params": meta.get("params", 0),
                "optimizer": meta.get("optimizer", ""),
                "rewritten_prompt": res["optimized_prompt"],
                "raw_tokens": res["raw_tokens"],
                "optimized_tokens": res["optimized_tokens"],
                "token_delta": res["token_delta"],
                "reduction_pct": res["reduction_pct"],
                "latency_ms": res["slm_latency_ms"]
            })
        except Exception as e:
            logger.error(f"Error evaluating model {mid} in arena: {e}")
            results.append({
                "model_id": mid,
                "model_name": mid,
                "error": str(e)
            })

    # Sort by token reduction descending
    results.sort(key=lambda x: x.get("reduction_pct", -999), reverse=True)

    return {
        "prompt": req.prompt,
        "raw_tokens": raw_tokens,
        "models_count": len(results),
        "leaderboard": results
    }


@app.get("/api/benchmarks/summary")
def get_benchmarks_summary():
    """Returns aggregate historical benchmark metrics, win rates, and TOON schemas."""
    return eval_store.summary_stats


@app.get("/api/benchmarks/pathways")
def get_pathways_comparison():
    """Returns dual-pathway analytics comparing Prompt -> SLM -> LLM for all 4 SLMs against Prompt -> LLM."""
    return eval_store.summary_stats.get("pathway_analytics", {})


@app.get("/api/benchmarks/historical")
def get_historical_samples(limit: int = 50, offset: int = 0, query: Optional[str] = None, model: Optional[str] = None):
    """Returns paginated historical benchmark results from the 13,338 sample CSV."""
    samples = eval_store.historical_samples
    if query:
        q = query.lower()
        samples = [
            s for s in samples
            if q in s["raw_prompt"].lower()
            or q in s.get("flan_adafactor", {}).get("output", "").lower()
            or q in s.get("flan_adamw", {}).get("output", "").lower()
            or q in s.get("t5_adafactor", {}).get("output", "").lower()
            or q in s.get("t5_adamw", {}).get("output", "").lower()
            or q in s.get("flan_output", "").lower()
            or q in s.get("t5_output", "").lower()
        ]

    paginated = samples[offset: offset + limit]
    return {
        "total": len(samples),
        "offset": offset,
        "limit": limit,
        "samples": paginated
    }


@app.get("/api/metrics/live")
def get_live_metrics():
    """Returns aggregated real-time metrics for the active session."""
    return eval_store.get_live_metrics()


@app.get("/api/presets")
def get_prompt_presets():
    """Returns curated prompt presets with optional structured data."""
    return eval_store.get_presets()


@app.post("/api/settings")
def update_settings(cfg: SettingsUpdate):
    """Updates server configurations for Ollama, LM Studio, or Gemini."""
    if cfg.ollama_url:
        llm_manager.ollama_url = cfg.ollama_url.rstrip("/")
    if cfg.lmstudio_url:
        llm_manager.lmstudio_url = cfg.lmstudio_url.rstrip("/")
    if cfg.gemini_api_key:
        llm_manager.gemini_api_key = cfg.gemini_api_key
        try:
            global client
            client = genai.Client(api_key=cfg.gemini_api_key)
        except Exception:
            pass
    return {"status": "updated"}


# --------------------------------------------------------------------------
# Legacy Endpoints (Fully Backwards-Compatible with Existing Unit Tests)
# --------------------------------------------------------------------------

@app.post("/optimize", response_model=OptimizeOnlyResponse)
def optimize_endpoint(request: PromptRequest):
    """Legacy endpoint preserved for test suite and external scripts."""
    raw_prompt = request.prompt
    if not raw_prompt and request.data is None:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    optimized_prompt, stats = optimizer.optimize(
        raw_prompt=raw_prompt or "",
        data=request.data,
        use_toon=request.use_toon
    )

    savings_pct = stats.get("token_savings_pct") if stats else None
    return OptimizeOnlyResponse(
        raw_prompt=raw_prompt or "",
        optimized_prompt=optimized_prompt,
        token_savings_pct=savings_pct,
        stats=stats
    )


@app.post("/chat", response_model=PromptResponse)
def chat_endpoint(request: PromptRequest):
    """Legacy chat endpoint preserved for test suite."""
    raw_prompt = request.prompt
    if not raw_prompt and request.data is None:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    optimized_prompt, stats = optimizer.optimize(
        raw_prompt=raw_prompt or "",
        data=request.data,
        use_toon=request.use_toon
    )

    if client is None:
        raise HTTPException(status_code=500, detail="GenAI client is not initialized. Please set GEMINI_API_KEY.")

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=optimized_prompt,
        )
        gemini_response = response.text
    except Exception as e:
        logger.error(f"Error calling Gemini API: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    savings_pct = stats.get("token_savings_pct") if stats else None
    return PromptResponse(
        raw_prompt=raw_prompt or "",
        optimized_prompt=optimized_prompt,
        response=gemini_response,
        token_savings_pct=savings_pct,
        stats=stats
    )
