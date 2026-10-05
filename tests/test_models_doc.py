import os
import re

def get_workspace_root():
    return os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

def test_models_file_exists():
    """AC 1: The file models.md is successfully created in the root of the working directory."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    assert os.path.exists(models_path), f"models.md not found at {models_path}"

def test_models_table_structure_and_entries():
    """AC 2-5: Verify models.md contains properly formatted Markdown table with all required columns and entries."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Split lines and find Markdown table
    lines = [line.strip() for line in content.splitlines() if line.strip()]
    table_lines = [l for l in lines if l.startswith("|") and l.endswith("|")]
    
    assert len(table_lines) >= 4, "Markdown table must contain header, delimiter, and at least 3 rows"

    header = [col.strip() for col in table_lines[0].split("|")[1:-1]]
    expected_columns = [
        "Folder Name",
        "Base Model",
        "Number of Parameters",
        "Algorithm Used",
        "Dataset Used",
    ]
    assert header == expected_columns, f"Header mismatch. Expected {expected_columns}, got {header}"

    # Parse rows into dicts (stripping any markdown code backticks from keys and values)
    rows = []
    for line in table_lines[2:]:
        cols = [c.strip() for c in line.split("|")[1:-1]]
        if len(cols) == len(expected_columns):
            row_dict = {k: v.strip("`") for k, v in zip(expected_columns, cols)}
            # Keep raw version as well for syntax checks
            row_dict["_raw"] = dict(zip(expected_columns, cols))
            rows.append(row_dict)

    # 1. Verify optimizer_lora entry (LoRA approach)
    lora_entry = next((r for r in rows if r["Folder Name"] == "optimizer_lora"), None)
    assert lora_entry is not None, "Missing entry for optimizer_lora in table"
    assert "t5-small" in lora_entry["Base Model"]
    assert "LoRA" in lora_entry["Algorithm Used"]
    assert "60,506,624" in lora_entry["Number of Parameters"], "Base param count missing in LoRA row"
    assert "60,801,536" in lora_entry["Number of Parameters"], "Total param count missing in LoRA row"
    assert "294,912" in lora_entry["Number of Parameters"], "Trainable adapter param count missing in LoRA row"
    assert "prompt1000.jsonl" in lora_entry["Dataset Used"]

    # 2. Verify optimizer_full entry (AdamW algorithm)
    full_entry = next((r for r in rows if r["Folder Name"] == "optimizer_full"), None)
    assert full_entry is not None, "Missing entry for optimizer_full in table"
    assert "t5-small" in full_entry["Base Model"]
    assert "AdamW" in full_entry["Algorithm Used"]
    assert "60,506,624" in full_entry["Number of Parameters"]
    assert "prompt1000.jsonl" in full_entry["Dataset Used"]

    # 3. Verify optimizer_full_adafactor entry (Adafactor algorithm)
    adafactor_entry = next((r for r in rows if r["Folder Name"] == "optimizer_full_adafactor"), None)
    assert adafactor_entry is not None, "Missing entry for optimizer_full_adafactor in table"
    assert "t5-small" in adafactor_entry["Base Model"]
    assert "Adafactor" in adafactor_entry["Algorithm Used"]
    assert "60,506,624" in adafactor_entry["Number of Parameters"]
    assert "prompt1000.jsonl" in adafactor_entry["Dataset Used"]

def test_t5_small_param_count():
    """AC 6: Verify base t5-small parameter count (60,506,624) is populated in the table."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert "60,506,624" in content, "Base t5-small parameter count 60,506,624 missing from models.md"

def test_markdown_table_formatting_validity():
    """Verify Markdown table has valid syntax and separator row."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    lines = [l.strip() for l in content.splitlines() if l.strip()]
    table_lines = [l for l in lines if l.startswith("|") and l.endswith("|")]
    
    separator = table_lines[1]
    separator_cells = [c.strip() for c in separator.split("|")[1:-1]]
    assert len(separator_cells) == 5
    for cell in separator_cells:
        assert re.match(r"^:?-+:?$", cell), f"Invalid separator cell: {cell}"

    for row in table_lines[2:]:
        row_cells = [c.strip() for c in row.split("|")[1:-1]]
        assert len(row_cells) == 5, f"Row has {len(row_cells)} columns instead of 5: {row}"

def resolve_workspace_path(rel_path):
    root_dir = get_workspace_root()
    p = os.path.join(root_dir, rel_path)
    if os.path.exists(p):
        return p
    archive_p = os.path.join(root_dir, "archive_v1_t5", rel_path)
    if os.path.exists(archive_p):
        return archive_p
    return p

def test_referenced_files_and_directories_exist():
    """Verify that all referenced training scripts, model directories, and datasets physically exist."""
    root_dir = get_workspace_root()
    
    # Model directories (check root or archive_v1_t5)
    for model_dir in ["optimizer_lora", "optimizer_full", "optimizer_full_adafactor", "optimizer_lora copy"]:
        p = resolve_workspace_path(model_dir)
        assert os.path.isdir(p), f"Referenced model directory does not exist: {p}"

    # Training scripts (check root or archive_v1_t5)
    for script in ["train.py", "train_adamw.py", "train_adafactor.py"]:
        p = resolve_workspace_path(script)
        assert os.path.isfile(p), f"Referenced training script does not exist: {p}"

    # Dataset file
    dataset_path = os.path.join(root_dir, "Datasets", "prompt1000.jsonl")
    assert os.path.isfile(dataset_path), f"Referenced dataset does not exist: {dataset_path}"

def test_checkpoint_directories_exist():
    """Verify that checkpoints documented in models.md exist on disk."""
    lora_checkpoints = ["checkpoint-500", "checkpoint-1000", "checkpoint-1500"]
    for ckpt in lora_checkpoints:
        p = resolve_workspace_path(os.path.join("optimizer_lora", ckpt))
        assert os.path.isdir(p), f"Missing checkpoint: {p}"

    full_checkpoints = ["checkpoint-500", "checkpoint-1000", "checkpoint-1500"]
    for ckpt in full_checkpoints:
        p = resolve_workspace_path(os.path.join("optimizer_full", ckpt))
        assert os.path.isdir(p), f"Missing checkpoint: {p}"

    adafactor_checkpoints = ["checkpoint-500", "checkpoint-1000", "checkpoint-1500"]
    for ckpt in adafactor_checkpoints:
        p = resolve_workspace_path(os.path.join("optimizer_full_adafactor", ckpt))
        assert os.path.isdir(p), f"Missing checkpoint: {p}"

    pilot_checkpoints = ["checkpoint-25", "checkpoint-50", "checkpoint-75"]
    for ckpt in pilot_checkpoints:
        p = resolve_workspace_path(os.path.join("optimizer_lora copy", ckpt))
        assert os.path.isdir(p), f"Missing pilot checkpoint: {p}"

def test_model_weight_artifacts_exist():
    """Verify that root-level model/adapter weight files and configs exist for all models."""
    # LoRA primary
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_lora", "adapter_model.safetensors")))
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_lora", "adapter_config.json")))

    # AdamW full fine-tune
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_full", "model.safetensors")))
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_full", "config.json")))

    # Adafactor full fine-tune
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_full_adafactor", "model.safetensors")))
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_full_adafactor", "config.json")))

    # Pilot LoRA
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_lora copy", "adapter_model.safetensors")))
    assert os.path.isfile(resolve_workspace_path(os.path.join("optimizer_lora copy", "adapter_config.json")))

def test_models_doc_run_and_checkpoint_accuracy():
    """Verify models.md accurately documents all checkpoints and complete 1,500-step runs."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Ensure optimizer_full documents checkpoint-1500 and does not contain obsolete stop claims
    assert "Training ended after 1,000 steps" not in content, "Obsolete/inaccurate claim about early termination found"
    assert "checkpoint-1500" in content

    # Ensure all three main model sections list checkpoint-1500
    sections = content.split("### ")
    lora_sec = next(s for s in sections if s.startswith("1. `optimizer_lora`"))
    adamw_sec = next(s for s in sections if s.startswith("2. `optimizer_full`"))
    adafactor_sec = next(s for s in sections if s.startswith("3. `optimizer_full_adafactor`"))

    assert "checkpoint-1500" in lora_sec
    assert "checkpoint-1500" in adamw_sec
    assert "checkpoint-1500" in adafactor_sec

def test_parameter_arithmetic_consistency():
    """Verify parameter count mathematics: Base (60,506,624) + LoRA Trainable (294,912) = 60,801,536."""
    base_params = 60506624
    lora_trainable = 294912
    lora_total = 60801536
    assert base_params + lora_trainable == lora_total

    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert f"{base_params:,}" in content
    assert f"{lora_trainable:,}" in content
    assert f"{lora_total:,}" in content

def test_checkpoint_internal_weights_exist():
    """Verify that model/adapter weight files physically exist within every single checkpoint directory."""
    checks = [
        ("optimizer_lora", ["checkpoint-500", "checkpoint-1000", "checkpoint-1500"], "adapter_model.safetensors"),
        ("optimizer_full", ["checkpoint-500", "checkpoint-1000", "checkpoint-1500"], "model.safetensors"),
        ("optimizer_full_adafactor", ["checkpoint-500", "checkpoint-1000", "checkpoint-1500"], "model.safetensors"),
        ("optimizer_lora copy", ["checkpoint-25", "checkpoint-50", "checkpoint-75"], "adapter_model.safetensors"),
    ]

    for model_dir, ckpts, weight_filename in checks:
        for ckpt in ckpts:
            weight_path = resolve_workspace_path(os.path.join(model_dir, ckpt, weight_filename))
            assert os.path.isfile(weight_path), f"Checkpoint weight missing at: {weight_path}"
            assert os.path.getsize(weight_path) > 100_000, f"Weight file suspiciously small at: {weight_path}"

def test_dataset_record_count():
    """Verify that Datasets/prompt1000.jsonl exists and contains exactly 1,000 JSON lines as documented."""
    import json
    root_dir = get_workspace_root()
    dataset_path = os.path.join(root_dir, "Datasets", "prompt1000.jsonl")
    assert os.path.isfile(dataset_path), f"Dataset not found: {dataset_path}"

    count = 0
    with open(dataset_path, "r", encoding="utf-8") as f:
        for line in f:
            line_str = line.strip()
            if line_str:
                data = json.loads(line_str)
                assert "raw_prompt" in data
                assert "optimized_prompt" in data
                count += 1

    assert count == 1000, f"Expected 1000 records in prompt1000.jsonl, found {count}"

def test_optimizer_checkpoint_state_sizes():
    """Verify Adafactor checkpoint optimizer state is highly compressed (~835 KB) vs AdamW (~484 MB)."""
    adamw_opt_pt = resolve_workspace_path(os.path.join("optimizer_full", "checkpoint-1500", "optimizer.pt"))
    adafactor_opt_pt = resolve_workspace_path(os.path.join("optimizer_full_adafactor", "checkpoint-1500", "optimizer.pt"))

    assert os.path.isfile(adamw_opt_pt), f"Missing {adamw_opt_pt}"
    assert os.path.isfile(adafactor_opt_pt), f"Missing {adafactor_opt_pt}"

    adamw_size = os.path.getsize(adamw_opt_pt)
    adafactor_size = os.path.getsize(adafactor_opt_pt)

    # AdamW stores 2 states per parameter (~484 MB)
    assert adamw_size > 400_000_000, f"AdamW optimizer.pt smaller than expected: {adamw_size}"
    # Adafactor factors states (~835 KB)
    assert adafactor_size < 5_000_000, f"Adafactor optimizer.pt larger than expected: {adafactor_size}"
    # Confirm massive memory difference (>100x ratio)
    assert adamw_size / adafactor_size > 100

def test_training_hyperparameter_consistency():
    """Verify models.md documented hyperparameters match actual training scripts."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Common hyperparameters across all 3 scripts
    assert "`per_device_train_batch_size`: 2" in content
    assert "`weight_decay`: 0.01" in content
    assert "`num_train_epochs`: 3" in content

    # Optimizer specific learning rates
    assert "`learning_rate`: 1e-3" in content  # LoRA and Adafactor
    assert "`learning_rate`: 5e-5" in content  # AdamW full fine-tune

def test_synthetic_data_generation_models_section_exists():
    """Verify models.md contains 'Synthetic Data Generation Models' section."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert "## Synthetic Data Generation Models" in content
    assert "Data Generation Models" in content

def test_synthetic_models_overview():
    """Verify that models.md contains an overview for Synthetic Data Generation Models."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    synthetic_sec = content.split("## Synthetic Data Generation Models")[1]
    assert "### Overview" in synthetic_sec
    assert "llama-3-groq-8b-tool-use" in synthetic_sec
    assert "deepseek-r1-distill-llama-8b" in synthetic_sec
    assert "prepare_data.py" in synthetic_sec
    assert "prepare_data_deepseek.py" in synthetic_sec
    assert "Datasets/agentlans_optimized_pairs.jsonl" in synthetic_sec
    assert "Datasets/deepseek_prompts_1000.jsonl" in synthetic_sec
    assert "http://localhost:1238/v1/chat/completions" in synthetic_sec

def test_llama_data_generation_model_entry():
    """Verify llama-3-groq-8b-tool-use entry exists with all required details."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert "llama-3-groq-8b-tool-use" in content
    assert "prepare_data.py" in content
    assert "Datasets/agentlans_optimized_pairs.jsonl" in content
    assert "standard prompt optimization" in content.lower()

    sec_llama = content.split("### 1. `llama-3-groq-8b-tool-use`")[1].split("### 2. `deepseek-r1-distill-llama-8b`")[0]
    assert "prepare_data.py" in sec_llama
    assert "Datasets/agentlans_optimized_pairs.jsonl" in sec_llama
    assert "standard prompt optimization" in sec_llama.lower()

def test_deepseek_data_generation_model_entry():
    """Verify deepseek-r1-distill-llama-8b entry exists with all required details."""
    root_dir = get_workspace_root()
    models_path = os.path.join(root_dir, "models.md")
    with open(models_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert "deepseek-r1-distill-llama-8b" in content
    assert "prepare_data_deepseek.py" in content
    assert "Datasets/deepseek_prompts_1000.jsonl" in content
    assert "anticipatory reasoning" in content.lower()

    sec_deepseek = content.split("### 2. `deepseek-r1-distill-llama-8b`")[1]
    assert "prepare_data_deepseek.py" in sec_deepseek
    assert "Datasets/deepseek_prompts_1000.jsonl" in sec_deepseek
    assert "anticipatory reasoning" in sec_deepseek.lower()

def test_synthetic_data_generation_references_exist():
    """Verify that generation scripts, input CSV, and datasets referenced in Synthetic Data Generation Models exist."""
    root_dir = get_workspace_root()
    assert os.path.isfile(os.path.join(root_dir, "prepare_data.py"))
    assert os.path.isfile(os.path.join(root_dir, "prepare_data_deepseek.py"))
    assert os.path.isfile(os.path.join(root_dir, "Datasets", "agentlans-prompt-quality", "agentlans_prompt-quality_train.csv"))
    assert os.path.isfile(os.path.join(root_dir, "Datasets", "agentlans_optimized_pairs.jsonl"))
    assert os.path.isfile(os.path.join(root_dir, "Datasets", "deepseek_prompts_1000.jsonl"))
    assert os.path.isfile(os.path.join(root_dir, "Datasets", "llamaprompt1000.jsonl"))
    assert os.path.isfile(os.path.join(root_dir, "Datasets", "deepseek_prompts.jsonl"))

def test_synthetic_system_prompts_match_scripts():
    """Verify that documented system prompts in models.md match the prompt text in the preparation scripts."""
    root_dir = get_workspace_root()
    with open(os.path.join(root_dir, "models.md"), "r", encoding="utf-8") as f:
        models_content = f.read()
    with open(os.path.join(root_dir, "prepare_data.py"), "r", encoding="utf-8") as f:
        llama_script = f.read()
    with open(os.path.join(root_dir, "prepare_data_deepseek.py"), "r", encoding="utf-8") as f:
        deepseek_script = f.read()

    # Llama prompt match
    llama_prompt = "You are an expert prompt engineer. Please rewrite the following user prompt to make it highly detailed, clear, and optimized for an LLM to understand. Return ONLY the rewritten prompt without any preamble or conversational filler."
    assert llama_prompt in models_content
    assert llama_prompt in llama_script

    # DeepSeek prompt match - verify all key lines and directives
    deepseek_lines = [
        "You are an expert prompt engineer and anticipatory reasoning agent.",
        "Please rewrite the following user prompt to make it highly detailed and optimized for an LLM.",
        "CRITICAL INSTRUCTION: You must anticipate 4 to 5 likely follow-up questions or logical next steps the user would take after asking this initial prompt. Preemptively weave context, instructions, or requested formatting into the refined prompt to address those future needs right now.",
        "Return ONLY the rewritten prompt without any preamble, conversational filler, or explicit breakdown of the follow-up questions."
    ]
    for line in deepseek_lines:
        assert line in models_content, f"Missing line in models.md: {line}"
        assert line in deepseek_script, f"Missing line in prepare_data_deepseek.py: {line}"

def test_synthetic_temperatures_and_endpoints_consistency():
    """Verify documented temperature, ports, and sample sizes match script definitions."""
    root_dir = get_workspace_root()
    with open(os.path.join(root_dir, "models.md"), "r", encoding="utf-8") as f:
        content = f.read()
    with open(os.path.join(root_dir, "prepare_data.py"), "r", encoding="utf-8") as f:
        llama_script = f.read()
    with open(os.path.join(root_dir, "prepare_data_deepseek.py"), "r", encoding="utf-8") as f:
        deepseek_script = f.read()

    # Temperature checks in documentation and scripts
    assert "Temperature: 0.7" in content
    assert '"temperature": 0.7' in llama_script
    assert "Temperature: 0.6" in content
    assert '"temperature": 0.6' in deepseek_script

    # Port checks (1238 active endpoint, 1234 error block note)
    assert "1238" in content
    assert "1234" in content
    assert "http://localhost:1238/v1/chat/completions" in llama_script
    assert "http://localhost:1238/v1/chat/completions" in deepseek_script
    assert "port 1234" in llama_script
    assert "port 1234" in deepseek_script

    # Sample sizes in documentation and scripts
    assert "80,000" in content
    assert "sample_size=80000" in llama_script
    assert "1,000" in content
    assert "sample_size=1000" in deepseek_script

def test_archived_v1_directory_documentation():
    """Verify models.md documents the archive_v1_t5 directory."""
    root_dir = get_workspace_root()
    with open(os.path.join(root_dir, "models.md"), "r", encoding="utf-8") as f:
        content = f.read()

    assert "archive_v1_t5" in content
    assert os.path.isdir(os.path.join(root_dir, "archive_v1_t5"))

def test_synthetic_datasets_records_and_schema():
    """Verify Datasets/agentlans_optimized_pairs.jsonl (66,468) and llamaprompt1000.jsonl (1,000) schema and records."""
    import json
    root_dir = get_workspace_root()
    
    # 1. agentlans_optimized_pairs.jsonl
    llama_dataset_path = os.path.join(root_dir, "Datasets", "agentlans_optimized_pairs.jsonl")
    assert os.path.isfile(llama_dataset_path)

    count = 0
    with open(llama_dataset_path, "r", encoding="utf-8") as f:
        for line in f:
            line_str = line.strip()
            if line_str:
                data = json.loads(line_str)
                assert "raw_prompt" in data
                assert "optimized_prompt" in data
                assert "original_quality" in data
                count += 1

    assert count == 66468, f"Expected 66468 records, found {count}"

    # 2. llamaprompt1000.jsonl (1,000 pilot records)
    pilot_path = os.path.join(root_dir, "Datasets", "llamaprompt1000.jsonl")
    assert os.path.isfile(pilot_path)

    pilot_count = 0
    with open(pilot_path, "r", encoding="utf-8") as f:
        for line in f:
            line_str = line.strip()
            if line_str:
                pilot_data = json.loads(line_str)
                assert "raw_prompt" in pilot_data
                assert "optimized_prompt" in pilot_data
                pilot_count += 1

    assert pilot_count == 1000, f"Expected 1000 records, found {pilot_count}"

def test_synthetic_input_dataset_csv_header():
    """Verify input CSV exists and has prompt and quality columns referenced by scripts."""
    import csv
    root_dir = get_workspace_root()
    csv_path = os.path.join(root_dir, "Datasets", "agentlans-prompt-quality", "agentlans_prompt-quality_train.csv")
    assert os.path.isfile(csv_path)

    with open(csv_path, "r", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        first_row = next(reader)
        assert "prompt" in first_row
        assert "quality" in first_row

def test_synthetic_scripts_compilation():
    """Verify that both data preparation scripts compile cleanly without syntax errors."""
    root_dir = get_workspace_root()
    for script_name in ["prepare_data.py", "prepare_data_deepseek.py"]:
        script_path = os.path.join(root_dir, script_name)
        with open(script_path, "r", encoding="utf-8") as f:
            code = f.read()
        compiled = compile(code, script_path, "exec")
        assert compiled is not None



