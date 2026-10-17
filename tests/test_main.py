import os
import pytest
from unittest.mock import patch
from fastapi import HTTPException

os.environ["USE_MOCK_OPTIMIZER"] = "1"
from main import app, health_check, chat_endpoint, PromptRequest


def test_health_check():
    res = health_check()
    assert res == {"status": "healthy"}


@patch("main.optimizer.use_mock", True)
@patch("main.client")
def test_chat_endpoint(mock_client):
    class MockResponse:
        text = "This is a mocked Gemini response."

    class MockModels:
        def generate_content(self, model, contents):
            return MockResponse()

    mock_client.models = MockModels()

    req = PromptRequest(prompt="Hello world!")
    res = chat_endpoint(req)
    assert res.raw_prompt == "Hello world!"
    assert res.optimized_prompt is not None
    assert "Please provide a detailed and highly accurate response to the following query:" in res.optimized_prompt
    assert res.response == "This is a mocked Gemini response."


def test_chat_endpoint_empty_prompt():
    req = PromptRequest(prompt="")
    with pytest.raises(HTTPException) as exc_info:
        chat_endpoint(req)
    assert exc_info.value.status_code == 400
    assert "Prompt cannot be empty" in exc_info.value.detail


@patch("main.optimizer.use_mock", True)
@patch("main.client", None)
def test_chat_endpoint_uninitialized_client():
    req = PromptRequest(prompt="Hello")
    with pytest.raises(HTTPException) as exc_info:
        chat_endpoint(req)
    assert exc_info.value.status_code == 500
    assert "GenAI client is not initialized" in exc_info.value.detail


@patch("main.optimizer.use_mock", True)
@patch("main.client")
def test_chat_endpoint_gemini_error(mock_client):
    class FailingModels:
        def generate_content(self, model, contents):
            raise RuntimeError("Gemini API service unavailable")

    mock_client.models = FailingModels()
    req = PromptRequest(prompt="Hello")
    with pytest.raises(HTTPException) as exc_info:
        chat_endpoint(req)
    assert exc_info.value.status_code == 500
    assert "Gemini API service unavailable" in exc_info.value.detail
