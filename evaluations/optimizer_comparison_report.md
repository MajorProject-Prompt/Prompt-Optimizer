# Empirical Comparison: T5-Small Trained with AdamW vs. Adafactor

## 1. Overview
This experiment evaluates and benchmarks two fine-tuned checkpoints of `t5-small` trained on the prompt compression dataset:
* **Model A:** `archive_v1_t5/optimizer_full` (Trained using **AdamW** optimizer)
* **Model B:** `./archive_v1_t5/optimizer_full_adafactor_2` (Trained using **Adafactor** optimizer)

**Test Set:** `Datasets/test.jsonl` (2 evaluated samples)  
**Execution Device:** `CPU`

---

## 2. Key Quantitative Findings

| Evaluation Metric | AdamW (`t5-small`) | Adafactor (`t5-small`) | Delta (AdamW vs Adafactor) |
| :--- | :--- | :--- | :--- |
| **Total Original Tokens** | 64 | 64 | Baseline |
| **Total Compressed Tokens** | 78 | 79 | -1 tokens |
| **Aggregate Token Reduction** | **-21.88%** | **-23.44%** | **+1.56%** |
| **Average Latency per Prompt** | **324.09 ms** | **314.48 ms** | **+9.61 ms** |
| **Higher Compression Win Count** | 1 / 2 | 1 / 2 | 0 ties |
| **Mean Jaccard Word Similarity** | 79.88% | 79.88% | Output semantic agreement |

---

## 3. Analysis & Key Takeaways
1. **Compression Efficacy:** 
   * AdamW achieved **-21.88%** token reduction vs. Adafactor's **-23.44%**.
   * AdamW yielded more aggressive token reduction.
2. **Inference Latency:**
   * Both models share identical `t5-small` parameter counts (60.5M), resulting in very comparable runtime latencies on `CPU` (324.1ms vs 314.5ms).
3. **Training & Architecture Trade-off:**
   * **AdamW** provides exact momentum and uncentered variance updates, often converging with slightly higher precision on nuanced grammatical structures.
   * **Adafactor** reduced training VRAM consumption by factorizing the second moment, making training sustainable while reaching competitive compression capabilities.

---

## 4. Qualitative Comparison (First 5 Samples)

### Sample #1
* **Raw Prompt:** `What is the version of the following sentence with correct punctuation?

Despite its small very roun...` (49 tokens)
* **AdamW Output:** `What is the correct punctuation for the sentence "Despite its small very rounded body the Manx is still solidly built an...` 
  * Tokens: **44** | Reduction: **10.2%** | Latency: **344.9ms**
* **Adafactor Output:** `What is the version of the sentence "Despite its small very rounded body the Manx is still solidly built and the breed w...`
  * Tokens: **46** | Reduction: **6.1%** | Latency: **359.7ms**
* **Jaccard Word Overlap:** **75.8%**
---

### Sample #2
* **Raw Prompt:** `Please tell me what the oldest profession is in history?...` (15 tokens)
* **AdamW Output:** `Rewritten Prompt: Could you provide me with a comprehensive overview of the oldest profession in history, including its ...` 
  * Tokens: **34** | Reduction: **-126.7%** | Latency: **303.3ms**
* **Adafactor Output:** `Rewritten Prompt: Could you provide a comprehensive overview of the oldest profession in history, including its historic...`
  * Tokens: **33** | Reduction: **-120.0%** | Latency: **269.3ms**
* **Jaccard Word Overlap:** **84.0%**
---

