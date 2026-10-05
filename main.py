import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from google import genai
from optimizer import PromptOptimizer
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Prompt Optimization Middleware")

# Initialize the Google GenAI client
# Expected to pick up GEMINI_API_KEY from environment
try:
    client = genai.Client()
except Exception as e:
    logger.error(f"Failed to initialize GenAI client: {e}")
    client = None

# Initialize the optimizer (Phase 2/3 uses the trained local model!)
optimizer = PromptOptimizer(model_name="t5-small", use_mock=False, adapter_path="./optimizer_lora")

class PromptRequest(BaseModel):
    prompt: str

class PromptResponse(BaseModel):
    raw_prompt: str
    optimized_prompt: str
    response: str

@app.post("/chat", response_model=PromptResponse)
async def chat_endpoint(request: PromptRequest):
    raw_prompt = request.prompt
    if not raw_prompt:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    logger.info(f"Received raw prompt: {raw_prompt}")

    # Optimize the prompt via the local top layer
    optimized_prompt = optimizer.optimize(raw_prompt)
    logger.info(f"Optimized prompt: {optimized_prompt}")

    if client is None:
        raise HTTPException(status_code=500, detail="GenAI client is not initialized. Please check your API Key.")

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

    return PromptResponse(
        raw_prompt=raw_prompt,
        optimized_prompt=optimized_prompt,
        response=gemini_response
    )

@app.get("/health")
def health_check():
    return {"status": "healthy"}
