# Empirical Comparison: Flan-T5-Base (AdamW) vs. T5-Small (Adafactor) (13338 Samples on GPU)

## 1. Overview
This benchmark evaluates the architectural transition from T5-Small (60.5M parameters) to Flan-T5-Base (247.6M parameters):
- **Model A:** `./archive_v1_t5/optimizer_full_adafactor_2` (T5-Small fine-tuned with Adafactor)
- **Model B:** `./optimizer_flan_adamw` (Flan-T5-Base fine-tuned with AdamW)

- **Test Set:** `Datasets/test.jsonl` (13338 evaluated samples)
- **Execution Device:** `CUDA (NVIDIA GeForce RTX 4070)`
- **Batch Size:** 64
- **Total Duration:** 2133.16 seconds (6.3 samples/sec)

---

## 2. Key Quantitative Findings

| Evaluation Metric | T5-Small (Adafactor, 60.5M) | Flan-T5-Base (AdamW, 247.6M) | Delta (Flan-T5 vs T5-Small) |
| :--- | :---: | :---: | :---: |
| **Parameters** | 60,506,624 | 247,577,856 | +187,071,232 (4.09x) |
| **Total Original Tokens** | 1,678,596 | 1,788,839 | Scaled Tokenizer Count |
| **Total Output Tokens** | 797,900 | 832,297 | Generated Tokens |
| **Aggregate Token Reduction** | **52.47%** | **53.47%** | **+1.01%** |
| **Average Latency per Prompt** | **34.94 ms** | **123.33 ms** | **+88.40 ms** |
| **Win Rate (Higher Compression)** | 3062 / 13338 (23.0%) | 10173 / 13338 (76.3%) | 103 ties |
| **Mean Jaccard Similarity** | 43.04% | 43.04% | Inter-model Lexical Overlap |

---

## 3. Qualitative Comparison (First 10 Samples)

### Sample #1
- **Raw Prompt:** `What is the version of the following sentence with correct punctuation?

Despite its small very rounded body the Manx is still solidly built...`
- **T5-Small Output:** `What is the version of the sentence "Despite its small very rounded body the Manx is still solidly built and the breed weighs in at a respec...`
  - Tokens: **46** | Reduction: **6.1%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `What is the version of the sentence "Despite its small very rounded body the Manx is still solidly built and the breed weighs in at a respec...`
  - Tokens: **46** | Reduction: **20.7%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **100.0%**

---

### Sample #2
- **Raw Prompt:** `Please tell me what the oldest profession is in history?...`
- **T5-Small Output:** `Rewritten Prompt: Could you provide a comprehensive overview of the oldest profession in history, including its historical context, key achi...`
  - Tokens: **33** | Reduction: **-120.0%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Could you provide me with a comprehensive overview of the oldest professions in history, including their names, dates, and...`
  - Tokens: **37** | Reduction: **-54.2%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **50.0%**

---

### Sample #3
- **Raw Prompt:** `Context: "this Agreement. “Dutch Subsidiary” shall mean any Subsidiary that is incorporated or organized under the laws of The Netherlands. ...`
- **T5-Small Output:** `Here is the rewritten prompt: "Please provide detailed information about the EEA Member Country's 'ECF Required Percentage' policy, includin...`
  - Tokens: **60** | Reduction: **86.5%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: "What are the percentages for Excess Cash Flow in the Agreement between the Dutch Subsidiary and the EEA Financial Institu...`
  - Tokens: **83** | Reduction: **81.6%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **14.0%**

---

### Sample #4
- **Raw Prompt:** `!Given an array of string, that each string is supposed to be an email, how do I make sure each item in this array in a valid email, removin...`
- **T5-Small Output:** `Rewritten Prompt: Given an array of string that each string is supposed to be an email, how can I ensure each item in this array in a valid ...`
  - Tokens: **79** | Reduction: **10.2%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Given an array of strings, each string being a valid email, how can I ensure each item in this array is a valid email by r...`
  - Tokens: **83** | Reduction: **14.4%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **83.0%**

---

### Sample #5
- **Raw Prompt:** `Explain what amortization is in reference to mutual fund accounting on fixed income securities....`
- **T5-Small Output:** `Rewritten Prompt: Can you provide a detailed explanation of amortization in relation to mutual fund accounting for fixed income securities, ...`
  - Tokens: **51** | Reduction: **-155.0%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Can you provide a detailed explanation of amortization, specifically focusing on how it is applied to mutual fund accounti...`
  - Tokens: **44** | Reduction: **-51.7%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **50.0%**

---

### Sample #6
- **Raw Prompt:** `You are an AI assistant, who knows every language and how to translate one language to another. Given a task, you explain in simple steps wh...`
- **T5-Small Output:** `Rewritten Prompt: Translate the provided Italian news commentary into Zhuang while preserving numberical values, special characters, and pro...`
  - Tokens: **124** | Reduction: **58.7%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Please translate the following Italian news commentary into Zhuang language while preserving numberical values, special ch...`
  - Tokens: **147** | Reduction: **52.4%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **59.1%**

---

### Sample #7
- **Raw Prompt:** `Create a visual representation comparing residential energy usage and commercial energy usage....`
- **T5-Small Output:** `Rewritten Prompt: Develop a comprehensive visual representation that compares residential energy usage with commercial energy usage, includi...`
  - Tokens: **38** | Reduction: **-100.0%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Please generate a comprehensive visual representation that accurately compares residential energy usage with commercial en...`
  - Tokens: **43** | Reduction: **-53.6%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **39.0%**

---

### Sample #8
- **Raw Prompt:** `Please answer a question about the following article about Hindu philosophy:

Ancient and medieval Hindu texts identify six pramāṇas as corr...`
- **T5-Small Output:** `Rewritten Prompt: Can you identify six pramas as correct means of accurate knowledge and truths in the context of ancient and medieval Hindu...`
  - Tokens: **68** | Reduction: **73.7%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Can you specify which pramanas are considered accurate means of accurate knowledge and truths by ancient and medieval Hind...`
  - Tokens: **48** | Reduction: **82.1%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **34.9%**

---

### Sample #9
- **Raw Prompt:** `Teacher:You are given a sentence in Polish. Your job is to translate the Polish sentence into English.
Teacher: Now, understand the problem?...`
- **T5-Small Output:** `Rewritten Prompt: Translate the Polish sentence "I jeli o tym pomylicie, zajce, które s dobre w podejmowaniu takich decyzji, bd y i rozmnaa ...`
  - Tokens: **113** | Reduction: **31.1%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Please translate the Polish sentence "I jeli o tym pomylicie, zajce s dobre w podejmowaniu takich decyzji, bd y i rozmnaa ...`
  - Tokens: **117** | Reduction: **32.4%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **84.6%**

---

### Sample #10
- **Raw Prompt:** `Write a .bat script to merge the sub directories into one directory and rename all files by adding the sub directory name as prefix....`
- **T5-Small Output:** `Rewritten Prompt: "Please generate a.bat script that merges all subdirectories into a single directory, then renames all files by adding the...`
  - Tokens: **48** | Reduction: **-33.3%** | Latency: **46.60 ms**
- **Flan-T5 Output:** `Rewritten Prompt: Please generate a .bat script that merges all subdirectories into one directory, then renames all files by adding the subd...`
  - Tokens: **56** | Reduction: **-24.4%** | Latency: **149.55 ms**
- **Jaccard Agreement:** **62.5%**

---

