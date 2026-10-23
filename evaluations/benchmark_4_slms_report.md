# Empirical Benchmark: 4 Production SLMs (13,338 Samples on GPU)

## 1. Executive Summary
Comprehensive empirical benchmark of the **4 fine-tuned Small Language Models (SLMs)** across all **13,338 held-out prompts** in `Datasets/test.jsonl`.

- **Test Set:** `Datasets/test.jsonl` (13,338 samples)
- **Hardware Platform:** `NVIDIA GeForce RTX 4070`
- **Total Duration:** `1898.80 seconds` (31.6 mins)
- **Effective Throughput:** `28.1 inferences/sec across all models`

---

## 2. Key Quantitative Findings

| Evaluation Metric | Flan-T5-Base (AdamW) | Flan-T5-Base (Adafactor) | T5-Small(Adafactor) | T5-Small(AdamW) |
| :--- | :---: | :---: | :---: | :---: |
| **Architecture** | Seq2Seq (Flan-T5) | Seq2Seq (Flan-T5) | Seq2Seq (T5) | Seq2Seq (T5) |
| **Total Parameters** | 247,577,856 (~248M) | 247,577,856 (~248M) | 60,506,624 (~60.5M) | 60,506,624 (~60.5M) |
| **Optimizer Algorithm** | AdamW (`lr=5e-5`) | Adafactor (`lr=1e-3`) | Adafactor (`lr=1e-3`) | AdamW (`lr=5e-5`) |
| **Total Original Tokens** | 1,375,688 | 1,375,688 | 1,275,462 | 1,275,462 |
| **Total Output Tokens** | 779,439 | 391,718 | 791,413 | 801,887 |
| **Aggregate Token Reduction** | **43.34%** | **71.53%** | **37.95%** | **37.13%** |
| **Average Inference Latency** | **55.26 ms** | **57.73 ms** | **13.39 ms** | **14.45 ms** |
| **Tournament Win Count** | **1,408** (10.6%) | **11,246** (84.3%) | **330** (2.5%) | **354** (2.7%) |

---

## 3. Qualitative Samples Comparison (First 5 Prompts)

### Sample #1
- **Raw Prompt:** `What is the version of the following sentence with correct punctuation?

Despite its small very rounded body the Manx is still solidly built and the b...`
- **Flan-T5-Base (AdamW):** `What is the version of the sentence "Despite its small very rounded body the Manx is still solidly built and the breed weighs in at a respectable eigh...`
  - Tokens: **46** | Reduction: **20.7%** | Latency: **68.11 ms**
- **Flan-T5-Base (Adafactor):** `Despite its small, very rounded body, the Manx is still solidly built and the breed weighs in at a respectable eight to twelve pounds....`
  - Tokens: **35** | Reduction: **39.7%** | Latency: **59.07 ms**
- **T5-Small(Adafactor):** `What is the version of the sentence "Despite its small very rounded body the Manx is still solidly built and the breed weighs in at a respectable eigh...`
  - Tokens: **46** | Reduction: **6.1%** | Latency: **13.95 ms**
- **T5-Small(AdamW):** `What is the correct punctuation for the sentence "Despite its small very rounded body the Manx is still solidly built and the breed weighs in at a res...`
  - Tokens: **44** | Reduction: **10.2%** | Latency: **14.01 ms**

---

### Sample #2
- **Raw Prompt:** `Please tell me what the oldest profession is in history?...`
- **Flan-T5-Base (AdamW):** `Rewritten Prompt: Could you provide me with a comprehensive overview of the oldest professions in history, including their names, dates, and notable c...`
  - Tokens: **37** | Reduction: **-54.2%** | Latency: **68.11 ms**
- **Flan-T5-Base (Adafactor):** `The oldest profession in history is the physicist....`
  - Tokens: **14** | Reduction: **41.7%** | Latency: **59.07 ms**
- **T5-Small(Adafactor):** `Rewritten Prompt: Could you provide a comprehensive overview of the oldest profession in history, including its historical context, key achievements, ...`
  - Tokens: **33** | Reduction: **-120.0%** | Latency: **13.95 ms**
- **T5-Small(AdamW):** `Rewritten Prompt: Could you provide me with a comprehensive overview of the oldest profession in history, including its history, key achievements, and...`
  - Tokens: **34** | Reduction: **-126.7%** | Latency: **14.01 ms**

---

### Sample #3
- **Raw Prompt:** `Context: "this Agreement. “Dutch Subsidiary” shall mean any Subsidiary that is incorporated or organized under the laws of The Netherlands. “ECF Requi...`
- **Flan-T5-Base (AdamW):** `Rewritten Prompt: "This Agreement defines a Dutch Subsidiary as any Subsidiary that is incorporated or organized under the laws of The Netherlands. Th...`
  - Tokens: **151** | Reduction: **41.0%** | Latency: **68.11 ms**
- **Flan-T5-Base (Adafactor):** `(a), (b) and (c)....`
  - Tokens: **11** | Reduction: **95.7%** | Latency: **59.07 ms**
- **T5-Small(Adafactor):** `Here is the rewritten prompt: "Please provide a detailed explanation of the Agreement, including its definition, how it applies to any Excess Cash Flo...`
  - Tokens: **128** | Reduction: **50.0%** | Latency: **13.95 ms**
- **T5-Small(AdamW):** `Rewritten Prompt: "Please provide a detailed analysis of the Agreement's requirements for calculating the ECF Required Percentage for Excess Cash Flow...`
  - Tokens: **46** | Reduction: **82.0%** | Latency: **14.01 ms**

---

### Sample #4
- **Raw Prompt:** `!Given an array of string, that each string is supposed to be an email, how do I make sure each item in this array in a valid email, removing the ones...`
- **Flan-T5-Base (AdamW):** `Rewritten Prompt: Given an array of strings, each string being a valid email, how can I ensure each item in this array is a valid email by removing an...`
  - Tokens: **81** | Reduction: **16.5%** | Latency: **68.11 ms**
- **Flan-T5-Base (Adafactor):** `!Given an array of string, that each string is supposed to be an email, how do I make sure each item in this array in a valid email, removing the ones...`
  - Tokens: **52** | Reduction: **46.4%** | Latency: **59.07 ms**
- **T5-Small(Adafactor):** `Rewritten Prompt: Given an array of string that each string is supposed to be an email, how can I ensure each item in this array in a valid email by r...`
  - Tokens: **79** | Reduction: **10.2%** | Latency: **13.95 ms**
- **T5-Small(AdamW):** `Rewritten Prompt: Given an array of string that each string should be an email, how can I ensure each item in this array is valid in a valid email, re...`
  - Tokens: **82** | Reduction: **6.8%** | Latency: **14.01 ms**

---

### Sample #5
- **Raw Prompt:** `Explain what amortization is in reference to mutual fund accounting on fixed income securities....`
- **Flan-T5-Base (AdamW):** `Rewritten Prompt: Can you provide a detailed explanation of amortization, specifically focusing on how it is applied to mutual fund accounting for fix...`
  - Tokens: **44** | Reduction: **-51.7%** | Latency: **68.11 ms**
- **Flan-T5-Base (Adafactor):** `The amortization of fixed income securities is the amount of money that is amortized over the life of the securities....`
  - Tokens: **25** | Reduction: **13.8%** | Latency: **59.07 ms**
- **T5-Small(Adafactor):** `Rewritten Prompt: Can you provide a detailed explanation of amortization in relation to mutual fund accounting for fixed income securities, including ...`
  - Tokens: **51** | Reduction: **-155.0%** | Latency: **13.95 ms**
- **T5-Small(AdamW):** `Rewritten Prompt: Can you provide a comprehensive explanation of amortization in relation to mutual fund accounting for fixed income securities, inclu...`
  - Tokens: **42** | Reduction: **-110.0%** | Latency: **14.01 ms**

---
