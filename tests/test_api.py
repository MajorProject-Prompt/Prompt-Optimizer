import os
import pytest

os.environ["USE_MOCK_OPTIMIZER"] = "1"
from main import app, health_check, optimize_endpoint, PromptRequest
from optimizer import PromptOptimizer


def test_health_check():
    res = health_check()
    assert res == {"status": "healthy"}


def test_optimize_endpoint_pure_text():
    req = PromptRequest(
        prompt="write a python function to compute fibonacci numbers",
        use_toon=True
    )
    res = optimize_endpoint(req)
    assert res.optimized_prompt is not None
    assert len(res.optimized_prompt) > 0
    assert "fibonacci" in res.optimized_prompt


def test_optimize_endpoint_embedded_json():
    json_block = """```json
[
  {"id": 1, "task": "Design UI", "status": "Done"},
  {"id": 2, "task": "Implement API", "status": "In Progress"},
  {"id": 3, "task": "Write Tests", "status": "Todo"}
]
```"""
    req = PromptRequest(
        prompt=f"Review the following sprint tasks:\n{json_block}\nGive me a prioritized roadmap.",
        use_toon=True
    )
    res = optimize_endpoint(req)
    assert "```toon" in res.optimized_prompt
    assert "[3]{id,task,status}:" in res.optimized_prompt
    assert res.token_savings_pct is not None
    assert res.token_savings_pct > 0


def test_optimize_endpoint_explicit_data():
    req = PromptRequest(
        prompt="Generate a weekly executive summary for these sales metrics:",
        data=[
            {"region": "North", "sales": 15000, "target": 12000},
            {"region": "South", "sales": 8200, "target": 10000},
            {"region": "East", "sales": 19500, "target": 15000},
            {"region": "West", "sales": 11000, "target": 11000}
        ],
        use_toon=True
    )
    res = optimize_endpoint(req)
    assert "```toon" in res.optimized_prompt
    assert "[4]{region,sales,target}:" in res.optimized_prompt
    assert res.token_savings_pct is not None
    assert res.token_savings_pct > 25.0


def test_optimizer_direct_mock():
    opt = PromptOptimizer(use_mock=True)
    prompt = "Summarize user feedback."
    data = [{"user": "Alice", "rating": 5}, {"user": "Bob", "rating": 2}]
    res, stats = opt.optimize(prompt, data=data, use_toon=True)
    assert "```toon" in res
    assert "[2]{user,rating}:" in res
    assert stats["token_savings_pct"] > 0
