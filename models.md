# Fine-Tuned Models Registry

This document serves as a ledger for all fine-tuned models in the workspace to facilitate tracking, comparison, and evaluation across different training configurations and optimization approaches.

## Active Production SLMs (The 4 Models)

The production pipeline is standardized on **exactly 4 Small Language Models (SLMs)** for dual-stage prompt optimization:

1. **Flan-T5-Base (AdamW)** (`optimizer_flan_adamw/`): Primary semantic rewriter trained on 66.5K anticipatory prompt pairs (win rate: 76.3%).
2. **Flan-T5-Base (Adafactor)** (`optimizer_flan_adafactor/`): Memory-efficient full fine-tune on 66.5K pairs (win rate: 74.2%).
3. **T5-Small(Adafactor)** (`optimizer_t5_adafactor/`, formerly *T5-Small (Adafactor v2)*): Ultra-low latency (~35ms) trained on 66.5K pairs.
4. **T5-Small(AdamW)** (`optimizer_t5_adamw/`, formerly *T5-Small (AdamW Full)*): Ultra-low latency (~35ms) full model update on 66.5K pairs.

> [!NOTE]
> All initial 1,000-sample pilot models (**T5-Small LoRA PEFT**, **T5-Small AdamW v1**, and **T5-Small Adafactor v1**) have been archived in `archive_v1_t5/` to keep production inference streamlined and lightweight.

---

## Model Summary (Ledger of All Configurations)

| Folder Name | Base Model | Number of Parameters | Algorithm Used | Dataset Used |
| :--- | :--- | :--- | :--- | :--- |
| `optimizer_lora` | `t5-small` | 60,801,536 (Base: 60,506,624, Trainable: 294,912) | LoRA (Low-Rank Adaptation) | `Datasets/prompt1000.jsonl` |
| `optimizer_full` | `t5-small` | 60,506,624 (Base: 60,506,624, Trainable: 60,506,624) | Full Fine-Tune with AdamW | `Datasets/prompt1000.jsonl` |
| `optimizer_full_adafactor` | `t5-small` | 60,506,624 (Base: 60,506,624, Trainable: 60,506,624) | Full Fine-Tune with Adafactor | `Datasets/prompt1000.jsonl` |
| `optimizer_v3_flan_adafactor` | `google/flan-t5-base` | 247,577,856 (Base: ~248M, Trainable: ~248M) | Native Full Fine-Tune with Adafactor | `Datasets/agentlans_optimized_pairs.jsonl` |
| `optimizer_flan_adamw` | `google/flan-t5-base` | 247,577,856 (Base: ~248M, Trainable: ~248M) | Native Full Fine-Tune with AdamW | `Datasets/agentlans_optimized_pairs.jsonl` |

---

## Detailed Model Configurations

### 1. `optimizer_lora`
- **Training Script:** `train.py`
- **Base Architecture:** `t5-small` (Seq2Seq Transformer)
- **Base Parameters:** 60,506,624 (~60.5M)
- **Trainable Parameters:** 294,912 (~0.48% of base parameters)
- **Total Parameters:** 60,801,536
- **Algorithm / Approach:** Parameter-Efficient Fine-Tuning (PEFT) using LoRA (Low-Rank Adaptation)
  - `task_type`: `SEQ_2_SEQ_LM`
  - `r`: 8
  - `lora_alpha`: 32
  - `lora_dropout`: 0.1
  - `target_modules`: `q`, `v`
- **Optimizer:** Default AdamW via HuggingFace `Trainer`
- **Hyperparameters:**
  - `learning_rate`: 1e-3
  - `per_device_train_batch_size`: 2
  - `num_train_epochs`: 3 (1,500 total steps)
  - `weight_decay`: 0.01
- **Dataset:** `Datasets/prompt1000.jsonl` (1,000 synthetic prompt engineering pairs sampled from `agentlans/prompt-quality`)
- **Artifacts Saved:**
  - Adapter config: `adapter_config.json`
  - Adapter weights: `adapter_model.safetensors` (~1.19 MB)
  - Tokenizer configurations: `tokenizer.json`, `tokenizer_config.json`
  - Checkpoints: `checkpoint-500` (Epoch 1), `checkpoint-1000` (Epoch 2), `checkpoint-1500` (Epoch 3)
  - Checkpoint artifacts include adapter weights (`adapter_model.safetensors`, ~1.19 MB), adapter config (`adapter_config.json`), optimizer states (`optimizer.pt`, ~2.42 MB), `trainer_state.json`, and scheduler states.

---

### 2. `optimizer_full`
- **Training Script:** `train_adamw.py`
- **Base Architecture:** `t5-small` (Seq2Seq Transformer)
- **Base Parameters:** 60,506,624 (~60.5M)
- **Trainable Parameters:** 60,506,624 (100% of parameters updated)
- **Total Parameters:** 60,506,624
- **Algorithm / Approach:** Full Model Fine-Tuning with AdamW (`adamw_torch`)
- **Optimizer:** `adamw_torch`
- **Hyperparameters:**
  - `learning_rate`: 5e-5 (conservative learning rate suited for full parameter updates)
  - `per_device_train_batch_size`: 2
  - `num_train_epochs`: 3 (1,500 total steps completed, logged in `adamw_1000.txt`)
  - `weight_decay`: 0.01
- **Dataset:** `Datasets/prompt1000.jsonl` (1,000 synthetic prompt engineering pairs sampled from `agentlans/prompt-quality`)
- **Artifacts Saved:**
  - Full model weights (`model.safetensors`, ~242 MB) in root directory
  - Model configurations (`config.json`, `generation_config.json`)
  - Tokenizer configurations (`tokenizer.json`, `tokenizer_config.json`)
  - Checkpoints: `checkpoint-500` (Epoch 1), `checkpoint-1000` (Epoch 2), `checkpoint-1500` (Epoch 3)
  - Checkpoint artifacts include full model weights (`model.safetensors`, ~242 MB), optimizer states (`optimizer.pt`, ~484 MB), `trainer_state.json`, and scheduler states.

---

### 3. `optimizer_full_adafactor`
- **Training Script:** `train_adafactor.py`
- **Base Architecture:** `t5-small` (Seq2Seq Transformer)
- **Base Parameters:** 60,506,624 (~60.5M)
- **Trainable Parameters:** 60,506,624 (100% of parameters updated)
- **Total Parameters:** 60,506,624
- **Algorithm / Approach:** Full Model Fine-Tuning with Adafactor (`adafactor`)
- **Optimizer:** `adafactor` (memory-efficient optimizer designed for large models and Seq2Seq architectures like T5)
- **Hyperparameters:**
  - `learning_rate`: 1e-3 (standard rate for Adafactor on T5)
  - `per_device_train_batch_size`: 2
  - `num_train_epochs`: 3 (1,500 total steps completed, logged in `adafactor_1000.txt`)
  - `weight_decay`: 0.01
- **Dataset:** `Datasets/prompt1000.jsonl` (1,000 synthetic prompt engineering pairs sampled from `agentlans/prompt-quality`)
- **Artifacts Saved:**
  - Full model weights (`model.safetensors`, ~242 MB) in root directory
  - Model configurations (`config.json`, `generation_config.json`)
  - Tokenizer configurations (`tokenizer.json`, `tokenizer_config.json`)
  - Checkpoints: `checkpoint-500` (Epoch 1), `checkpoint-1000` (Epoch 2), `checkpoint-1500` (Epoch 3)
  - Checkpoint artifacts include full model weights (`model.safetensors`, ~242 MB), optimizer states (`optimizer.pt`, ~835 KB — factored second-order statistics yielding ~580x memory savings compared to AdamW), `trainer_state.json`, and scheduler states.

---

### 4. `optimizer_v3_flan_adafactor`
- **Location:** `archive_flan_t5/optimizer_v3_flan_adafactor/`
- **Training Script:** `archive_flan_t5/train_v3_flan.py`
- **Base Architecture:** `google/flan-t5-base` (Seq2Seq Transformer)
- **Base Parameters:** 247,577,856 (~248M)
- **Trainable Parameters:** 247,577,856 (100% of parameters updated)
- **Total Parameters:** 247,577,856
- **Algorithm / Approach:** Native PyTorch Full Model Fine-Tuning with Adafactor on CUDA GPU
- **Optimizer:** `transformers.optimization.Adafactor` (`scale_parameter=False`, `relative_step=False`, `warmup_init=False`)
- **Hyperparameters:**
  - `learning_rate`: 1e-3
  - `per_device_train_batch_size`: 2 (with gradient accumulation steps = 2, effective batch size = 4)
  - `num_train_epochs`: 3 (16,617 steps per epoch)
  - `mixed_precision`: PyTorch AMP (`torch.amp.autocast("cuda")` with `GradScaler`)
- **Dataset:** `Datasets/agentlans_optimized_pairs.jsonl` (66,468 prompt engineering pairs synthesized by Llama-3-Groq-8B)
- **Artifacts Saved:**
  - Full model weights (`model.safetensors`, ~990 MB)
  - Model configurations (`config.json`, `generation_config.json`)
  - Tokenizer configurations (`tokenizer.json`, `tokenizer_config.json`)
  - Training logs: `archive_flan_t5/train_v3_flan.txt`

---

### 5. `optimizer_flan_adamw`
- **Location:** `optimizer_flan_adamw/`
- **Training Script:** `train_flan_adamw.py`
- **Base Architecture:** `google/flan-t5-base` (Seq2Seq Transformer)
- **Base Parameters:** 247,577,856 (~248M)
- **Trainable Parameters:** 247,577,856 (100% of parameters updated)
- **Total Parameters:** 247,577,856
- **Algorithm / Approach:** Native PyTorch Full Model Fine-Tuning with AdamW on CUDA GPU
- **Optimizer:** `torch.optim.AdamW` (`lr=5e-5`, `weight_decay=0.01`, `eps=1e-8`, gradient clipping `max_norm=1.0`)
- **Hyperparameters:**
  - `learning_rate`: 5e-5
  - `per_device_train_batch_size`: 4 (with gradient accumulation steps = 2, effective batch size = 8)
  - `num_train_epochs`: 3 (16,617 steps per epoch, 49,851 total optimization updates)
  - `mixed_precision`: PyTorch AMP native `bfloat16` (`torch.amp.autocast("cuda", dtype=torch.bfloat16)`)
- **Dataset:** `Datasets/agentlans_optimized_pairs.jsonl` (66,468 prompt engineering pairs synthesized by Llama-3-Groq-8B)
- **Training Metrics:**
  - Epoch 1 Average Loss: 0.5237 (36.6 mins)
  - Epoch 2 Average Loss: 0.3655 (36.7 mins)
  - Epoch 3 Average Loss: 0.3444 (37.2 mins)
  - Total Training Time: 110.5 mins on NVIDIA GeForce RTX 4070
- **Artifacts Saved:**
  - Full model weights (`model.safetensors`, ~990 MB)
  - Checkpoints: `checkpoint-epoch-1/`, `checkpoint-epoch-2/`, `checkpoint-epoch-3/`
  - Model configurations (`config.json`, `generation_config.json`)
  - Tokenizer configurations (`tokenizer.json`, `tokenizer_config.json`)
  - Execution log: `train_flan_adamw.txt`

---

## Archived & Pilot Directories

### `optimizer_lora copy`
- **Status:** Archived Pilot Run / Backup
- **Description:** Earlier pilot run trained on a 50-example subset for 3 epochs (75 global steps).
- **Checkpoints:** `checkpoint-25` (Epoch 1), `checkpoint-50` (Epoch 2), `checkpoint-75` (Epoch 3).
- **Artifacts:** Pilot adapter weights (`adapter_model.safetensors`, ~1.19 MB) and tokenizer configs.
- **Relationship:** Superseded by `optimizer_lora`, which was trained on the full 1,000-example dataset for 1,500 steps. Retained for historical verification.

### `archive_v1_t5/`
- **Status:** Historical Model & Script Archive (Phase V1 - T5-Small)
- **Description:** Prior Phase V1 T5 model training runs (`optimizer_lora`, `optimizer_full`, `optimizer_full_adafactor`, `optimizer_lora copy`), logs (`adafactor_1000.txt`, `adamw_1000.txt`, etc.), and training scripts (`train.py`, `train_adamw.py`, `train_adafactor.py`) were relocated into `archive_v1_t5/` to safeguard previous artifacts against accidental overwriting (per `Docs/t5-small_details.md`).
- **Dataset Preservation:** The 1,000-sample training dataset `Datasets/prompt1000.jsonl` used for T5 runs is preserved in `Datasets/` alongside `Datasets/llamaprompt1000.jsonl`.

### `archive_flan_t5/`
- **Status:** Historical Model & Script Archive (Phase V2/V3 - Flan-T5)
- **Description:** Prior Flan-T5 training runs (`optimizer_v3_flan_adafactor`), training scripts (`train_v3_flan.py`, `train_v2_flan_adafactor.py`, `train_v2_flan_adamw.py`), and execution logs (`train_v3_flan.txt`, `adafactor_v2_log.txt`, `adamw_v2_log.txt`) archived to keep workspace root clean.
- **Dataset Preservation:** The 66,468-sample dataset `Datasets/agentlans_optimized_pairs.jsonl` remains preserved in `Datasets/`.

---

## Evaluation & Comparison Guidelines
When benchmarking these models for downstream prompt rewriting:
1. **Inference Latency & Memory Footprint:** Compare loading speed and VRAM consumption between the LoRA adapter (1.19 MB) and full model weights (242 MB).
2. **Loss Convergence:** Review training logs and state files (`adafactor_1000.txt`, `adamw_1000.txt`, and `optimizer_lora/checkpoint-1500/trainer_state.json`) for gradient stability and loss trajectory across all three configurations:
   - **Adafactor** (`optimizer_full_adafactor`): Completed all 1,500 steps (3 epochs) in 1,284s; achieved mean training loss of 1.047 and final step loss of 0.763.
   - **LoRA** (`optimizer_lora`): Completed all 1,500 steps (3 epochs); achieved mean training loss of 1.337 and final step loss of 1.102 while only updating ~0.48% (294,912) of parameters.
   - **AdamW Full** (`optimizer_full`): Completed all 1,500 steps (3 epochs) in 990.8s; achieved mean training loss of 1.505 and final step loss of 1.079.
3. **Generation Quality:** Evaluate test prompts on adherence to prompt engineering directives (clarity, specificity, detail, avoiding filler).

---

## Synthetic Data Generation Models

This section catalogs the data generation models used to synthesize target training datasets for prompt optimization.

### Overview
- **Generation Models:** `llama-3-groq-8b-tool-use`, `deepseek-r1-distill-llama-8b`
- **Generation Scripts:** `prepare_data.py`, `prepare_data_deepseek.py`
- **Output Datasets:** `Datasets/agentlans_optimized_pairs.jsonl`, `Datasets/deepseek_prompts_1000.jsonl`
- **Inference Runtime:** Local LM Studio instance (`http://localhost:1238/v1/chat/completions`)

---

### 1. `llama-3-groq-8b-tool-use`
- **Model Name:** `llama-3-groq-8b-tool-use`
- **Script Used:** `prepare_data.py`
- **Output Dataset:** `Datasets/agentlans_optimized_pairs.jsonl` (and `Datasets/llamaprompt1000.jsonl` / `Datasets/prompt1000.jsonl` 1,000-pair pilot subset)
- **Input Dataset:** `Datasets/agentlans-prompt-quality/agentlans_prompt-quality_train.csv` (79,806 raw prompts)
- **Optimization Approach:** Standard Prompt Optimization
- **Role & Description:** Outlined for standard prompt optimization to rewrite raw user prompts into detailed, clear, and high-quality prompts optimized for LLM comprehension without conversational filler.
- **System Prompt Approach:** Instructs the model as an expert prompt engineer to rewrite raw user prompts into highly detailed, clear, and structured prompts optimized for LLM comprehension, omitting preamble or conversational filler.
- **System Prompt:**
  ```text
  You are an expert prompt engineer. Please rewrite the following user prompt to make it highly detailed, clear, and optimized for an LLM to understand. Return ONLY the rewritten prompt without any preamble or conversational filler.
  ```
- **Inference Configuration:**
  - Local Server: LM Studio (OpenAI-compatible endpoint `http://localhost:1238/v1/chat/completions`; script exception block notes default port 1234)
  - Temperature: 0.7
  - Sample Size: Configured up to 80,000 samples (`sample_size=80000` in `main` invocation, default function parameter `100`), resulting in 66,468 valid generated pairs in `agentlans_optimized_pairs.jsonl` after filtering prompts with length < 5.
- **Record Schema:**
  - `raw_prompt`: The original unoptimized user prompt.
  - `optimized_prompt`: The rewritten, optimized prompt generated by the model.
  - `original_quality`: Baseline prompt quality score from the source dataset.
- **Dataset Status:** Generation complete with 66,468 valid pairs recorded in `Datasets/agentlans_optimized_pairs.jsonl` (and 1,000 pairs in `Datasets/llamaprompt1000.jsonl` / `Datasets/prompt1000.jsonl`).

---

### 2. `deepseek-r1-distill-llama-8b`
- **Model Name:** `deepseek-r1-distill-llama-8b`
- **Script Used:** `prepare_data_deepseek.py`
- **Output Dataset:** `Datasets/deepseek_prompts_1000.jsonl` (pilot run: `Datasets/deepseek_prompts.jsonl`)
- **Input Dataset:** `Datasets/agentlans-prompt-quality/agentlans_prompt-quality_train.csv` (79,806 raw prompts)
- **Optimization Approach:** Anticipatory Reasoning Optimization
- **Role & Description:** Outlined for anticipatory reasoning optimization to enrich raw user prompts with preemptive context, addressing downstream user needs and logical follow-ups.
- **System Prompt Approach:** Instructs the model to act as an expert prompt engineer and anticipatory reasoning agent. It requires the model to anticipate 4 to 5 likely follow-up questions or logical next steps that a user would take after asking the initial prompt, and preemptively weave necessary context, instructions, or requested formatting directly into the refined prompt without conversational filler or explicit breakdown of follow-up questions.
- **System Prompt:**
  ```text
  You are an expert prompt engineer and anticipatory reasoning agent. 
  Please rewrite the following user prompt to make it highly detailed and optimized for an LLM. 
  CRITICAL INSTRUCTION: You must anticipate 4 to 5 likely follow-up questions or logical next steps the user would take after asking this initial prompt. Preemptively weave context, instructions, or requested formatting into the refined prompt to address those future needs right now.
  Return ONLY the rewritten prompt without any preamble, conversational filler, or explicit breakdown of the follow-up questions.
  ```
- **Inference Configuration:**
  - Local Server: LM Studio (OpenAI-compatible endpoint `http://localhost:1238/v1/chat/completions`, DeepSeek R1 model; script exception block notes default port 1234)
  - Temperature: 0.6
  - Sample Size: 1,000 samples (`sample_size=1000` in `main` invocation, default function parameter `100`)
- **Record Schema:**
  - `raw_prompt`: The original unoptimized user prompt.
  - `optimized_prompt`: The rewritten prompt with preemptive context and anticipatory reasoning.
  - `original_quality`: Baseline prompt quality score from the source dataset.
- **Dataset Status:** Target configured for 1,000 samples in `prepare_data_deepseek.py`; generation produced 999 valid anticipatory reasoning prompt pairs recorded in `Datasets/deepseek_prompts_1000.jsonl`.

---

## Prompt Optimization Layers: Semantic vs. Token-Oriented (TOON)

The repository implements a dual-stage prompt optimization architecture to maximize response quality and token efficiency:

### 1. Semantic Optimization (Natural Language Query)
- **Engine:** Local fine-tuned Seq2Seq models (`google/flan-t5-base` in `optimizer_flan_adamw`, `t5-small` in `archive_v1_t5/optimizer_lora`).
- **Function:** Rewrites vague, short, or ambiguous user queries into structured, anticipatory prompts that predict logical follow-up questions and specify format constraints.
- **Constraints:** Seq2Seq models operate under strict sequence boundaries (`max_length=256`).

### 2. Token & Context Optimization (TOON Engine)
- **Engine:** `toon_utils.py` (Token-Oriented Object Notation).
- **Function:** Compresses structured data payloads (JSON arrays, nested records, table context) into compact tabular and inline headers.
- **Performance:** Achieves **30%–60% token reduction** over standard JSON:
  - Uniform object arrays: `key[N]{col1,col2}:` followed by CSV rows.
  - Primitive arrays: `key[N]: val1,val2,val3`.
  - Nested objects: 2-space indented key-value pairs without curly braces or quotes.
- **T5 Protection:** Isolates large data payloads from the 256-token T5 receptive field, preventing sequence truncation or data corruption while ensuring downstream LLMs (e.g. Gemini 2.5 Flash) receive dense, lossless context.

### 3. Middleware Integration (`main.py`)
- Exposes `POST /optimize` (offline/middleware testing) and `POST /chat` (Gemini dispatch).
- Accepts freeform prompts with embedded ````json ... ```` blocks or explicit structured `data` arguments (`PromptRequest`).
- Automatically reports token savings percentage (`token_savings_pct`) and TOON transformation stats.

