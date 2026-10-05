from fastapi.testclient import TestClient
from main import app
from unittest.mock import patch

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}

@patch("main.optimizer.use_mock", True)
@patch("main.client")
def test_chat_endpoint(mock_client):
    # Mock the Gemini response from Google GenAI SDK
    class MockResponse:
        text = "This is a mocked Gemini response."
        
    class MockModels:
        def generate_content(self, model, contents):
            return MockResponse()
            
    mock_client.models = MockModels()

    response = client.post("/chat", json={"prompt": "Hello world!"})
    assert response.status_code == 200
    data = response.json()
    assert data["raw_prompt"] == "Hello world!"
    assert "optimized_prompt" in data
    # In mock mode, the optimizer prepends a string
    assert "Please provide a detailed and highly accurate response to the following query:" in data["optimized_prompt"]
    assert data["response"] == "This is a mocked Gemini response."

def test_chat_endpoint_empty_prompt():
    response = client.post("/chat", json={"prompt": ""})
    assert response.status_code == 400
    assert response.json()["detail"] == "Prompt cannot be empty"

@patch("main.optimizer.use_mock", True)
@patch("main.client", None)
def test_chat_endpoint_uninitialized_client():
    response = client.post("/chat", json={"prompt": "Hello"})
    assert response.status_code == 500
    assert "GenAI client is not initialized" in response.json()["detail"]

@patch("main.optimizer.use_mock", True)
@patch("main.client")
def test_chat_endpoint_gemini_error(mock_client):
    class FailingModels:
        def generate_content(self, model, contents):
            raise RuntimeError("Gemini API service unavailable")
            
    mock_client.models = FailingModels()
    response = client.post("/chat", json={"prompt": "Hello"})
    assert response.status_code == 500
    assert "Gemini API service unavailable" in response.json()["detail"]
