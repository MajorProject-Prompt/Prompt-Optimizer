# Implementation Plan: Workspace Mapping & Archival

## Goal Description
Before we move on to using new models (like DeepSeek or Qwen) or generating new prompt datasets, we need to securely catalog and archive our existing work. 

The goal of this plan is to map every file, script, and model folder in the current workspace to its specific algorithm and base model in a clear tabular format. Once mapped, we will move the training-related files and model weights into an `archive/` directory to ensure they are never accidentally modified or overwritten. From now on, any new approach will be built using fresh copies or new files entirely.

## Project Mapping (The V1 Era - `t5-small`)

Here is the current state of your workspace, mapping each file/folder to the algorithm and model it represents:

| File / Folder Name | Base Model | Algorithm / Purpose | Description |
| :--- | :--- | :--- | :--- |
| **`optimizer_lora/`** | `t5-small` | LoRA (PEFT) | The model weights for our initial Low-Rank Adaptation experiment. |
| **`optimizer_full/`** | `t5-small` | Full Fine-Tune (AdamW) | The model weights trained explicitly with the AdamW optimizer. |
| **`optimizer_full_adafactor/`** | `t5-small` | Full Fine-Tune (Adafactor) | The model weights trained with the memory-efficient Adafactor optimizer. |
| **`optimizer_full_adafactor_2/`** | `t5-small` | Full Fine-Tune (Adafactor) | A secondary training run/iteration of the Adafactor approach. |
| **`train.py`** | `t5-small` | LoRA (PEFT) | The original training script used to generate `optimizer_lora`. |
| **`train_adamw.py`** | `t5-small` | Full Fine-Tune (AdamW) | The specific script used to generate `optimizer_full`. |
| **`train_adafactor.py`** | `t5-small` | Full Fine-Tune (Adafactor) | The specific script used to generate the adafactor models. |
| **`adafactor_*.txt`** / **`adamw_*.txt`** | N/A | Evaluation/Logging | Text files containing the training logs and loss metrics for the runs. |
| **`prepare_data.py`** | `llama-3-groq` | Synthetic Data Gen | The script pointing to LM Studio to generate optimized target pairs. |
| **`main.py` & `optimizer.py`** | `t5-small` | FastAPI Middleware | The core server and inference scripts pointing to the V1 models. |
| **`models.md`** | N/A | Tracking | The automated markdown table maintaining a record of all generated models. |

---

## User Review Required
> [!IMPORTANT]
> To enforce the rule of "do not touch existing files when trying new approaches," I propose creating a folder named `archive_v1_t5`. 
> 
> We will move the specific training scripts (`train.py`, `train_adamw.py`, `train_adafactor.py`), the log `.txt` files, and the `optimizer_*` model folders into this archive. We will leave `models.md`, `main.py`, and `prepare_data.py` in the root, but when we build the new reasoning data generator, we will explicitly create `prepare_data_v2.py`.

## Proposed Changes

### 1. Create Archive Directory
We will create a new directory: `C:\Users\Shubham\Desktop\Prompt\archive_v1_t5`

### 2. Move Files (Preservation)
We will execute PowerShell commands to move the following items into the archive:
* `optimizer_lora/`
* `optimizer_lora copy/`
* `optimizer_full/`
* `optimizer_full_adafactor/`
* `optimizer_full_adafactor_2/`
* `train.py`
* `train_adamw.py`
* `train_adafactor.py`
* `adafactor_1000.txt`, `adafactor_main.txt`, `adamw_1000.txt`, `adamw_main.txt`

*(Note: We will not edit or delete these files; they will simply be stored safely).*

### 3. Establish New Rules of Engagement
For all future requests:
1. **Never edit `main.py`**. If the API architecture changes, we copy it to `main_v2.py`.
2. **Never edit `prepare_data.py`**. We will create `prepare_data_reasoning.py` for the new DeepSeek approach.
3. **Never edit existing datasets**. New datasets will have new names (e.g., `prompt1000_reasoning.jsonl`).

## Verification Plan

### Manual Verification
1. I will execute the move commands.
2. I will run `ls` on the root directory to prove that the old training scripts and model folders have been successfully secured inside `archive_v1_t5`.
3. You will be able to review the root directory and see a clean workspace ready for Phase V2.
