import os
import logging
from typing import Any, Dict, Optional, Union
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from google import genai
from optimizer import PromptOptimizer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Prompt Optimization Middleware (TOON + Semantic)",
    description="Dual-stage prompt optimization using TOON for token compression and fine-tuned Seq2Seq models for semantic enrichment.",
    version="2.0.0"
)

# Initialize the Google GenAI client
try:
    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        client = genai.Client(api_key=gemini_key)
    else:
        logger.info("GEMINI_API_KEY not set in environment. GenAI client is offline.")
        client = None
except Exception as e:
    logger.warning(f"GenAI client not initialized: {e}")
    client = None

# Detect best available model/adapter path
local_flan = "./optimizer_flan_adamw"
local_lora = "./archive_v1_t5/optimizer_lora"

if os.path.exists(local_flan):
    model_name = local_flan
    adapter_path = None
elif os.path.exists(local_lora):
    model_name = "t5-small"
    adapter_path = local_lora
else:
    model_name = "t5-small"
    adapter_path = None

use_mock_env = os.getenv("USE_MOCK_OPTIMIZER", "false").lower() in ("1", "true", "yes")

if use_mock_env:
    logger.info("USE_MOCK_OPTIMIZER is set. Initializing mock PromptOptimizer.")
    optimizer = PromptOptimizer(use_mock=True)
else:
    try:
        optimizer = PromptOptimizer(model_name=model_name, use_mock=False, adapter_path=adapter_path)
        logger.info(f"Loaded PromptOptimizer with model={model_name}, adapter={adapter_path}")
    except Exception as e:
        logger.warning(f"Failed to load local model weights ({e}). Initializing mock PromptOptimizer.")
        optimizer = PromptOptimizer(use_mock=True)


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


@app.post("/optimize", response_model=OptimizeOnlyResponse)
def optimize_endpoint(request: PromptRequest):
    """
    Optimizes prompt instructions and structured data without dispatching to downstream LLMs.
    Useful for preprocessing, evaluation, and token savings verification.
    """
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
    """
    Dual-stage prompt optimization (TOON + Semantic T5) forwarded to Google Gemini.
    """
    raw_prompt = request.prompt
    if not raw_prompt and request.data is None:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    logger.info(f"Received raw prompt: {raw_prompt}")

    # Dual-stage optimization: TOON compresses data, T5 enriches instructions
    optimized_prompt, stats = optimizer.optimize(
        raw_prompt=raw_prompt or "",
        data=request.data,
        use_toon=request.use_toon
    )
    logger.info(f"Optimized prompt: {optimized_prompt}")

    if client is None:
        raise HTTPException(status_code=500, detail="GenAI client is not initialized. Please set GEMINI_API_KEY.")

    # Forward optimized prompt to target LLM (Gemini)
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


@app.get("/health")
def health_check():
    return {"status": "healthy"}
