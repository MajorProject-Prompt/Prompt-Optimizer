import os
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, AsyncMock

os.environ["USE_MOCK_OPTIMIZER"] = "1"
from main import app

client = TestClient(app)


def test_system_status():
    res = client.get("/api/status")
    assert res.status_code == 200
    data = res.json()
    assert "status" in data
    assert "device" in data
    assert "providers" in data


def test_list_slms():
    res = client.get("/api/slms")
    assert res.status_code == 200
    slms = res.json()
    assert len(slms) >= 6
    ids = [m["id"] for m in slms]
    name_map = {m["id"]: m["name"] for m in slms}

    # Exactly 4 core SLMs
    assert "flan_adamw" in ids
    assert "flan_adafactor" in ids
    assert "t5_adafactor" in ids
    assert "t5_adamw" in ids
    assert "bypass" in ids
    assert "mock" in ids

    # Check renamed models and verified naming
    assert name_map["flan_adamw"] == "Flan-T5-Base (AdamW)"
    assert name_map["flan_adafactor"] == "Flan-T5-Base (Adafactor)"
    assert name_map["t5_adafactor"] == "T5-Small(Adafactor)"
    assert name_map["t5_adamw"] == "T5-Small(AdamW)"

    # Verify archived models are not active in production list
    assert "t5_lora" not in ids
    assert "t5_adafactor_1" not in ids


def test_list_downstream_models():
    res = client.get("/api/downstream-models")
    assert res.status_code == 200
    data = res.json()
    assert "providers" in data
    assert "models" in data
    # At least none/none should always be present
    model_ids = [m["id"] for m in data["models"]]
    assert "none/none" in model_ids


def test_pipeline_mock_slm_no_downstream():
    payload = {
        "prompt": "Explain gravity in simple terms.",
        "slm_id": "mock",
        "downstream_provider": "none",
        "downstream_model": "none",
        "use_toon": True,
        "compare_mode": False
    }
    res = client.post("/api/pipeline", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "optimization" in data
    assert "downstream" in data
    assert data["optimization"]["model_id"] == "mock"
    assert data["optimization"]["optimized_tokens"] > 0
    assert "gravity" in data["optimization"]["optimized_prompt"].lower()


def test_pipeline_with_toon_structured_data():
    payload = {
        "prompt": "Summarize this order status:",
        "slm_id": "mock",
        "downstream_provider": "none",
        "downstream_model": "none",
        "data": [
            {"order_id": 101, "item": "Keyboard", "price": 49.99},
            {"order_id": 102, "item": "Mouse", "price": 25.00}
        ],
        "use_toon": True
    }
    res = client.post("/api/pipeline", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["optimization"]["toon_stats"] is not None
    assert "```toon" in data["optimization"]["optimized_prompt"]
    assert data["optimization"]["toon_tokens_saved"] > 0


@patch("main.llm_manager.dispatch", new_callable=AsyncMock)
def test_pipeline_with_mocked_ollama(mock_dispatch):
    mock_dispatch.return_value = {
        "provider": "ollama",
        "model": "llama3:latest",
        "response": "Here is the summarized budget for your trip.",
        "latency_ms": 420.5,
        "prompt_tokens": 45,
        "completion_tokens": 20,
        "total_tokens": 65,
        "tokens_per_sec": 47.5
    }

    payload = {
        "prompt": "How do I make a budget for a trip?",
        "slm_id": "mock",
        "downstream_provider": "ollama",
        "downstream_model": "llama3:latest",
        "compare_mode": False
    }
    res = client.post("/api/pipeline", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["downstream"]["response"] == "Here is the summarized budget for your trip."
    assert data["downstream"]["tokens_per_sec"] == 47.5


def test_arena_tournament():
    payload = {
        "prompt": "Write a python function to compute factorial.",
        "model_ids": ["mock", "bypass"]
    }
    res = client.post("/api/arena", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["models_count"] == 2
    assert len(data["leaderboard"]) == 2


def test_benchmarks_summary():
    res = client.get("/api/benchmarks/summary")
    assert res.status_code == 200
    data = res.json()
    assert "dataset_total_samples" in data
    assert data["dataset_total_samples"] == 13338
    assert "models_benchmarked" in data
    assert "toon_benchmarks" in data
    assert "training_convergence" in data
    assert "pathway_analytics" in data


def test_benchmarks_pathways():
    res = client.get("/api/benchmarks/pathways")
    assert res.status_code == 200
    data = res.json()
    assert "direct_baseline" in data
    assert "pathways" in data
    assert "benchmarks_charts" in data
    assert data["direct_baseline"]["total_input_tokens"] > 1_000_000

    pathway_ids = [p["id"] for p in data["pathways"]]
    assert "flan_adafactor" in pathway_ids
    assert "flan_adamw" in pathway_ids
    assert "t5_adafactor" in pathway_ids
    assert "t5_adamw" in pathway_ids


def test_benchmarks_historical():
    res = client.get("/api/benchmarks/historical?limit=10&offset=0")
    assert res.status_code == 200
    data = res.json()
    assert "total" in data
    assert "samples" in data
    assert len(data["samples"]) <= 10

    # Verify 4 SLM outputs per sample
    if data["samples"]:
        sample = data["samples"][0]
        assert "flan_adafactor" in sample
        assert "flan_adamw" in sample
        assert "t5_adafactor" in sample
        assert "t5_adamw" in sample
        assert sample["flan_adafactor"]["tokens"] > 0


def test_live_metrics():
    res = client.get("/api/metrics/live")
    assert res.status_code == 200
    data = res.json()
    assert "total_runs" in data
    assert "avg_token_savings_pct" in data
    assert "estimated_cost_saved_usd" in data


def test_presets():
    res = client.get("/api/presets")
    assert res.status_code == 200
    presets = res.json()
    assert len(presets) >= 4
    categories = [p["category"] for p in presets]
    assert "TOON Structured Compression" in categories
    assert "Semantic Optimization" in categories


@patch("main.llm_manager.dispatch", new_callable=AsyncMock)
def test_pipeline_dual_pathway_comparison(mock_dispatch):
    # Mock dispatch returns different responses for direct vs optimized
    async def side_effect(prompt, provider, model, system=None):
        if "Please provide a comprehensive" in prompt:
            # Pathway 1 (SLM -> LLM)
            return {
                "provider": "ollama",
                "model": "llama3:latest",
                "response": "Pathway 1: Optimized response from Ollama.",
                "latency_ms": 350.0,
                "prompt_tokens": 30,
                "completion_tokens": 15,
                "total_tokens": 45,
                "tokens_per_sec": 42.8
            }
        else:
            # Pathway 2 (Direct Prompt -> LLM)
            return {
                "provider": "ollama",
                "model": "llama3:latest",
                "response": "Pathway 2: Direct baseline response from Ollama.",
                "latency_ms": 520.0,
                "prompt_tokens": 10,
                "completion_tokens": 25,
                "total_tokens": 35,
                "tokens_per_sec": 48.0
            }

    mock_dispatch.side_effect = side_effect

    payload = {
        "prompt": "Explain photosynthesis.",
        "slm_id": "mock",
        "downstream_provider": "ollama",
        "downstream_model": "llama3:latest",
        "compare_mode": True
    }
    res = client.post("/api/pipeline", json=payload)
    assert res.status_code == 200
    data = res.json()

    # Check Pathway 1
    assert "pathway_slm_llm" in data
    assert data["pathway_slm_llm"]["llm_latency_ms"] == 350.0
    assert data["pathway_slm_llm"]["completion_tokens"] == 15

    # Check Pathway 2
    assert "pathway_direct" in data
    assert data["pathway_direct"]["llm_latency_ms"] == 520.0
    assert data["pathway_direct"]["completion_tokens"] == 25

    # Check Comparative Metrics
    assert "metrics" in data
    m = data["metrics"]
    assert m["time_saved_ms"] == 170.0  # 520 - 350
    assert m["token_savings"] == 10  # 25 - 15
    assert m["faster_version"] == "optimized"


def test_export_csv_endpoint():
    res = client.get("/api/metrics/export-csv")
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    assert "timestamp,slm_id,downstream_provider" in res.text


def test_reset_metrics_endpoint():
    res = client.post("/api/metrics/reset")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "cleared"

    # Confirm live metrics are cleanly reset to 0
    res_live = client.get("/api/metrics/live")
    assert res_live.status_code == 200
    live_data = res_live.json()
    assert live_data["total_runs"] == 0
    assert live_data["avg_token_savings_pct"] == 0.0
    assert live_data["history"] == []

