# Project Journey: Prompt Optimization Middleware

## Goal Description
This document summarizes the end-to-end journey of building a Prompt Optimization Middleware system. The goal was to build a "top layer" that intercepts a user's raw prompt, uses a lightweight local model to optimize/rewrite the prompt into a highly detailed version, and forwards it to a powerful foundational model (Gemini). 

This walkthrough is designed to help explain the **what**, **how**, and **why** of the technical decisions made throughout the project.

---

## The Workflow Journey

The entire project was completed in four major phases, mapped out below:

```mermaid
flowchart TD
    %% Phase 1
    subgraph Phase1 [Phase 1: Architecture & API Gateway]
        A(FastAPI Application) --> B(Mock Optimizer)
        B --> C(Gemini API Integration)
    end
    
    %% Phase 2
    subgraph Phase2 [Phase 2: Data Preparation]
        D(AgentLans Dataset) --> E{Synthesize Targets?}
        E -->|Yes| F[Generate Pairs via LM Studio]
        E -->|Format Fix| G(prompt1000.jsonl)
    end
    
    %% Phase 3
    subgraph Phase3 [Phase 3: Local Model Fine-Tuning]
        G --> H(HuggingFace Datasets)
        H --> I[LoRA Adapter Training]
        I --> J(T5-small base model)
        J --> K[(optimizer_lora/)]
    end
    
    %% Phase 4
    subgraph Phase4 [Phase 4: Deployment]
        K --> L(Load Adapter in FastAPI)
        L --> M[Live Traffic Inference]
    end

    %% Connections across phases
    Phase1 -.- Phase2
    Phase2 ==> Phase3
    Phase3 ==> Phase4
    
    style Phase1 fill:#f9f,stroke:#333,stroke-width:2px
    style Phase2 fill:#bbf,stroke:#333,stroke-width:2px
    style Phase3 fill:#bfb,stroke:#333,stroke-width:2px
    style Phase4 fill:#fbf,stroke:#333,stroke-width:2px
```

---

## Phase Breakdown

### 1. Architecture & API Gateway (`main.py`)
* **What we did:** Built a FastAPI server to act as the middleware layer. Initially, we used a `PromptOptimizer` class in a "mock mode" that simply appended a hardcoded string to the prompt before sending it to Gemini.
* **Why:** This allowed us to quickly verify that the end-to-end routing worked (User -> API -> Mock -> Gemini -> User) without being blocked by model training.

### 2. Data Preparation (`prepare_data.py`)
* **What we did:** We explored the `agentlans-prompt-quality` dataset. We realized it only contained prompts and quality scores, but lacked the "idealized/optimized" target prompts required for supervised learning. We initially wrote a script to use a teacher model (via Ollama / LM Studio) to generate these targets, culminating in a custom dataset (`prompt1000.jsonl`). We also had to fix the JSON formatting to ensure it complied with the JSON Lines (JSONL) standard.
* **Why:** A translation model like T5 needs distinct input-output pairs to learn. Using a larger model to generate synthetic targets is a standard industry practice for bootstrapping training data for smaller models (often called *knowledge distillation*). The strict JSONL formatting is required by the HuggingFace `datasets` library for efficient batch loading.

### 3. Local Model Fine-Tuning (`train.py`)
* **What we did:** We loaded the `prompt1000.jsonl` dataset, tokenized the text, and fine-tuned a lightweight `t5-small` model using a technique called **LoRA** (Low-Rank Adaptation) via the `peft` library.
* **Why:** Full fine-tuning of an LLM updates all of its internal weights, which requires massive GPU memory. LoRA freezes the original model and only trains a tiny, separate matrix of weights (an adapter). This allowed the model to be trained quickly and efficiently on local consumer hardware.

### 4. Deployment
* **What we did:** Once the training completed and the LoRA adapter was saved to the `optimizer_lora` directory, we updated `main.py` to set `use_mock=False` and provided the `adapter_path`. 
* **Why:** This closed the loop. The FastAPI server now loads the newly trained local T5 model into memory on startup. When a user sends a prompt, the local model infers the optimized prompt in milliseconds before making the expensive network call to Gemini, achieving the ultimate goal of the project.
