# Empirical Comparison: T5-Small Trained with AdamW vs. Adafactor

## 1. Overview
This experiment evaluates and benchmarks two fine-tuned checkpoints of `t5-small` trained on the prompt compression dataset:
* **Model A:** `./archive_v1_t5/optimizer_full` (Trained using **AdamW** optimizer)
* **Model B:** `./archive_v1_t5/optimizer_full_adafactor_2` (Trained using **Adafactor** optimizer)

**Test Set:** `Datasets/test.jsonl` (100 evaluated samples)  
**Execution Device:** `CPU`

---

## 2. Key Quantitative Findings

| Evaluation Metric | AdamW (`t5-small`) | Adafactor (`t5-small`) | Delta (AdamW vs Adafactor) |
| :--- | :--- | :--- | :--- |
| **Total Original Tokens** | 12667 | 12667 | Baseline |
| **Total Compressed Tokens** | 6073 | 5783 | +290 tokens |
| **Aggregate Token Reduction** | **52.06%** | **54.35%** | **-2.29%** |
| **Average Latency per Prompt** | **721.03 ms** | **686.26 ms** | **+34.77 ms** |
| **Higher Compression Win Count** | 38 / 100 | 61 / 100 | 1 ties |
| **Mean Jaccard Word Similarity** | 41.75% | 41.75% | Output semantic agreement |

---

## 3. Analysis & Key Takeaways
1. **Compression Efficacy:** 
   * AdamW achieved **52.06%** token reduction vs. Adafactor's **54.35%**.
   * Adafactor yielded more aggressive token reduction.
2. **Inference Latency:**
   * Both models share identical `t5-small` parameter counts (60.5M), resulting in very comparable runtime latencies on `CPU` (721.0ms vs 686.3ms).
3. **Training & Architecture Trade-off:**
   * **AdamW** provides exact momentum and uncentered variance updates, often converging with slightly higher precision on nuanced grammatical structures.
   * **Adafactor** reduced training VRAM consumption by factorizing the second moment, making training sustainable while reaching competitive compression capabilities.

---

## 4. Qualitative Comparison (First 5 Samples)

### Sample #1
* **Raw Prompt:** `What is the version of the following sentence with correct punctuation?

Despite its small very roun...` (49 tokens)
* **AdamW Output:** `What is the correct punctuation for the sentence "Despite its small very rounded body the Manx is still solidly built an...` 
  * Tokens: **44** | Reduction: **10.2%** | Latency: **508.6ms**
* **Adafactor Output:** `What is the version of the sentence "Despite its small very rounded body the Manx is still solidly built and the breed w...`
  * Tokens: **46** | Reduction: **6.1%** | Latency: **535.3ms**
* **Jaccard Word Overlap:** **75.8%**
---

### Sample #2
* **Raw Prompt:** `Please tell me what the oldest profession is in history?...` (15 tokens)
* **AdamW Output:** `Rewritten Prompt: Could you provide me with a comprehensive overview of the oldest profession in history, including its ...` 
  * Tokens: **34** | Reduction: **-126.7%** | Latency: **408.6ms**
* **Adafactor Output:** `Rewritten Prompt: Could you provide a comprehensive overview of the oldest profession in history, including its historic...`
  * Tokens: **33** | Reduction: **-120.0%** | Latency: **392.3ms**
* **Jaccard Word Overlap:** **84.0%**
---

### Sample #3
* **Raw Prompt:** `Context: "this Agreement. “Dutch Subsidiary” shall mean any Subsidiary that is incorporated or organ...` (443 tokens)
* **AdamW Output:** `Rewritten Prompt: Given the context of this Agreement, what percentages are used for Excess Cash Flow?...` 
  * Tokens: **27** | Reduction: **93.9%** | Latency: **381.1ms**
* **Adafactor Output:** `Here is the rewritten prompt: "Please provide detailed information about the EEA Member Country's 'ECF Required Percenta...`
  * Tokens: **60** | Reduction: **86.5%** | Latency: **767.7ms**
* **Jaccard Word Overlap:** **9.8%**
---

### Sample #4
* **Raw Prompt:** `!Given an array of string, that each string is supposed to be an email, how do I make sure each item...` (88 tokens)
* **AdamW Output:** `Rewritten Prompt: Given an array of string that each string should be an email, how can I ensure each item in this array...` 
  * Tokens: **82** | Reduction: **6.8%** | Latency: **945.0ms**
* **Adafactor Output:** `Rewritten Prompt: Given an array of string that each string is supposed to be an email, how can I ensure each item in th...`
  * Tokens: **79** | Reduction: **10.2%** | Latency: **961.2ms**
* **Jaccard Word Overlap:** **77.4%**
---

### Sample #5
* **Raw Prompt:** `Explain what amortization is in reference to mutual fund accounting on fixed income securities....` (20 tokens)
* **AdamW Output:** `Rewritten Prompt: Can you provide a comprehensive explanation of amortization in relation to mutual fund accounting for ...` 
  * Tokens: **42** | Reduction: **-110.0%** | Latency: **485.5ms**
* **Adafactor Output:** `Rewritten Prompt: Can you provide a detailed explanation of amortization in relation to mutual fund accounting for fixed...`
  * Tokens: **51** | Reduction: **-155.0%** | Latency: **593.6ms**
* **Jaccard Word Overlap:** **53.7%**
---

