# Review Paper Version Ledger & Documentation

This directory maintains the complete academic review and research paper lifecycle for the **Prompt Optimization & Compression Middleware** project, tracking architectural scaling, empirical benchmarks, and system evolution from early single-model pilots to production multi-tier deployment.

---

## Active / Production Version

* **Current Active Version:** **v3.0 (Heterogeneous Multi-Provider & Dual-Pathway Amortization)**
* **LaTeX Source:** [`main.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/main.tex)
* **Compiled PDF:** [`main.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/main.pdf) (10 pages, 299 KB)
* **Bibliography:** [`references.bib`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/references.bib) (22 entries)

---

## Version History & Comparison Matrix

| Version | Title | Target Scope | Core Models | Key Contributions | Compiled Artifacts |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **v1.0** *(Oct 9, 2026)* | *Compressing LLM Prompts with Fine-Tuned Small Language Models: A Short Survey and Experimental Analysis* | Initial literature survey & local SLM proof-of-concept | T5-Small (60.5M) [LoRA, AdamW, Adafactor] | • 4-category compression taxonomy<br>• T5-Small middleware proxy<br>• Adafactor vs. AdamW optimizer benchmark (580x state memory reduction)<br>• Single downstream cloud API (Gemini) | [`main_v1.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v1.0_initial_survey/main_v1.pdf) (6 pages, 227 KB)<br>[`main_v1.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v1.0_initial_survey/main_v1.tex) |
| **v2.0** *(Oct 17, 2026)* | *Dual-Stage Prompt Optimization and Compression for Large Language Models: Combining Token-Oriented Object Notation with Fine-Tuned Small Language Models* | Architectural scaling & structured context preservation | T5-Small (60.5M) & Flan-T5-Base (247.6M) | • Token-Oriented Object Notation (TOON) engine (52.28% token savings on JSON)<br>• Receptive field decoupling (isolating data context from SLM)<br>• Scaling to Flan-T5-Base on CUDA<br>• 13,338-sample head-to-head benchmark (Flan-T5 76.3% win rate) | [`main_v2.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v2.0_toon_flan_scaling/main_v2.pdf) (8 pages, 286 KB)<br>[`main_v2.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v2.0_toon_flan_scaling/main_v2.tex) |
| **v3.0** *(Oct 23, 2026 / Current)* | *Dual-Stage Prompt Optimization and Compression for Large Language Models: Combining Token-Oriented Object Notation with Fine-Tuned Small Language Models* | Production multi-tier deployment & real-time A/B amortization | Flan-T5-Base (AdamW & Adafactor) & T5-Small (Adafactor & AdamW) | • Heterogeneous Downstream LLM Dispatcher (Local Ollama, On-Prem LM Studio, Cloud Gemini)<br>• Real-time Dual-Pathway A/B Evaluation Framework ($\Delta N, \Delta \tau$)<br>• Multi-SLM Tournament Arena<br>• Empirical latency amortization (+201ms Ollama, +246ms LM Studio, +137ms Gemini)<br>• Expanded bibliography (LLaMA-3, DeepSeek-R1) | [`main.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/main.pdf) (10 pages, 299 KB)<br>[`main.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/main.tex) |

---

## Detailed Version Changelogs

### Version 1.0 — Initial Survey & T5 Proof-of-Concept (Oct 9, 2026)
* **Directory:** `versions/v1.0_initial_survey/`
* **Title:** *Compressing LLM Prompts with Fine-Tuned Small Language Models: A Short Survey and Experimental Analysis*
* **Author:** Shubham (*Independent Researcher*)
* **Summary:**
  - Structured survey of prompt compression literature (2020–2025) across 4 categories: Extractive (LLMLingua, Selective Context), Abstractive (T5, Cmprsr, PCRL), Soft Prompts (GIST, ICAE, AutoCompressor), and Optimization (APE, OPRO, DSPy).
  - Proposed lightweight T5-Small (60.5M parameter) compression middleware upstream of frontier cloud APIs (Google Gemini 2.5 Flash).
  - Investigated training efficiency comparing LoRA PEFT (295K params), Full AdamW (60.5M params), and Full Adafactor (60.5M params).
  - Demonstrated that Adafactor delivers a 580$\times$ reduction in optimizer state memory (835 KB vs 484 MB) while achieving the lowest loss (0.763) and 52.49% token reduction.
* **Artifacts:**
  - [`main_v1.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v1.0_initial_survey/main_v1.tex): Original single-column LaTeX source.
  - [`main_v1.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v1.0_initial_survey/main_v1.pdf): 6-page compiled PDF (227 KB).
  - [`references.bib`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v1.0_initial_survey/references.bib): 20 references.

---

### Version 2.0 — Dual-Stage Middleware with TOON & Flan-T5 Scaling (Oct 17, 2026)
* **Directory:** `versions/v2.0_toon_flan_scaling/`
* **Title:** *Dual-Stage Prompt Optimization and Compression for Large Language Models: Combining Token-Oriented Object Notation with Fine-Tuned Small Language Models*
* **Author:** Shubham Jain (*Department of Computer Science and Engineering, JK Lakshmipat University, Jaipur, India*)
* **Summary:**
  - Introduced **Token-Oriented Object Notation (TOON)** (`toon_utils.py`) to eliminate JSON syntactic overhead without semantic loss. Achieved an aggregate **52.28% token reduction** across 5 enterprise schema types (order catalogs, server telemetry, security ACLs, cloud configs, support tickets).
  - Solved the SLM sequence truncation bottleneck ($O(256)$ token receptive field) by decoupling structured context from natural language instructions.
  - Scaled model architecture to `google/flan-t5-base` (247.6M parameters, a 4.09$\times$ scale increase) trained natively on an NVIDIA RTX 4070 with PyTorch bfloat16.
  - Executed a large-scale batched benchmark across 13,338 held-out test samples (`Datasets/test.jsonl`), demonstrating a **76.3% win rate** for Flan-T5-Base over T5-Small.
* **Artifacts:**
  - [`main_v2.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v2.0_toon_flan_scaling/main_v2.tex): Expanded LaTeX source with TOON grammar and 13,338-sample benchmark table.
  - [`main_v2.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v2.0_toon_flan_scaling/main_v2.pdf): 8-page compiled PDF (286 KB).
  - [`references.bib`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v2.0_toon_flan_scaling/references.bib): 20 references.

---

### Version 3.0 — Heterogeneous Multi-Tier LLMs & Dual-Pathway Amortization (Oct 23, 2026 / Current)
* **Directory:** `versions/v3.0_dual_pathway_multiprovider/` (mirrored at root `review_paper/`)
* **Title:** *Dual-Stage Prompt Optimization and Compression for Large Language Models: Combining Token-Oriented Object Notation with Fine-Tuned Small Language Models*
* **Author:** Shubham Jain (*Department of Computer Science and Engineering, JK Lakshmipat University, Jaipur, India*)
* **Summary:**
  - **Section 4.3 (Multi-Provider Heterogeneous LLM Dispatcher):** Formulated modular downstream integration supporting:
    1. Local Edge Inference: Ollama HTTP API (`LLaMA-3-8B-Instruct`) for air-gapped, zero-cost operations.
    2. On-Premises Structured Reasoning: LM Studio OpenAI-compatible endpoints (`DeepSeek-R1-Distill-Llama-8B`).
    3. Cloud Frontier Managed APIs: Google Gemini 2.5 Flash via Google GenAI SDK.
  - **Section 4.4 (Dual-Pathway A/B Evaluation Framework):** Formalized real-time comparative metrics:
    $$\Delta N = N_{\text{direct}} - N_{\text{opt}}, \quad \Delta \tau = \tau_{\text{direct}} - (\tau_{\text{SLM}} + \tau_{\text{LLM-opt}})$$
    alongside the Multi-SLM Tournament Arena (`POST /api/arena`).
  - **Section 5.4 & Table 5 (Dual-Pathway Latency Amortization):** Documented empirical proof of net negative latency ($\Delta \tau > 0$):
    - **Ollama (LLaMA-3-8B):** **52.74% token reduction**, **+201.5 ms** net turnaround saved.
    - **LM Studio (DeepSeek-R1-8B):** **52.94% token reduction**, **+246.3 ms** net turnaround saved.
    - **Google Gemini 2.5 Flash:** **52.92% token reduction**, **+137.8 ms** net turnaround saved.
  - **Bibliography:** Added citations for LLaMA 3 (`dubey2024llama3`) and DeepSeek-R1 (`deepseek2025r1`).
* **Artifacts:**
  - [`main.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/main.tex) / [`main_v3.tex`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v3.0_dual_pathway_multiprovider/main_v3.tex): 10-page LaTeX source.
  - [`main.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/main.pdf) / [`main_v3.pdf`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/versions/v3.0_dual_pathway_multiprovider/main_v3.pdf): 10-page compiled PDF (299 KB).
  - [`references.bib`](file:///c:/Users/Shubham/Desktop/Prompt/review_paper/references.bib): 22 BibTeX references.

---

## Directory Hierarchy

```
review_paper/
├── README.md                                  <-- Complete version ledger and changelog (this file)
├── main.tex                                   <-- Current production LaTeX source (v3.0)
├── references.bib                             <-- Current consolidated BibTeX entries
├── main.pdf                                   <-- Current compiled paper PDF (v3.0, 10 pages)
├── main.aux / main.bbl / main.blg / main.log  <-- Compilation artifacts
└── versions/
    ├── v1.0_initial_survey/
    │   ├── main_v1.tex                        <-- v1 LaTeX source
    │   ├── references.bib                     <-- v1 BibTeX
    │   └── main_v1.pdf                        <-- v1 Compiled PDF (6 pages, 227 KB)
    ├── v2.0_toon_flan_scaling/
    │   ├── main_v2.tex                        <-- v2 LaTeX source
    │   ├── references.bib                     <-- v2 BibTeX
    │   └── main_v2.pdf                        <-- v2 Compiled PDF (8 pages, 286 KB)
    └── v3.0_dual_pathway_multiprovider/
        ├── main_v3.tex                        <-- v3 LaTeX source
        ├── references.bib                     <-- v3 BibTeX
        └── main_v3.pdf                        <-- v3 Compiled PDF (10 pages, 299 KB)
```

---

## How to Compile Any Version

To recompile any paper version using MiKTeX from PowerShell:

```powershell
# Set MiKTeX PATH
$env:PATH = "C:\Users\Shubham\AppData\Local\Programs\MiKTeX\miktex\bin\x64;" + $env:PATH

# Compile Version 3.0 (Root)
cd c:\Users\Shubham\Desktop\Prompt\review_paper
pdflatex -interaction=nonstopmode main.tex
bibtex main
pdflatex -interaction=nonstopmode main.tex
pdflatex -interaction=nonstopmode main.tex

# Compile Version 1.0
cd c:\Users\Shubham\Desktop\Prompt\review_paper\versions\v1.0_initial_survey
pdflatex -interaction=nonstopmode main_v1.tex
bibtex main_v1
pdflatex -interaction=nonstopmode main_v1.tex
pdflatex -interaction=nonstopmode main_v1.tex

# Compile Version 2.0
cd c:\Users\Shubham\Desktop\Prompt\review_paper\versions\v2.0_toon_flan_scaling
pdflatex -interaction=nonstopmode main_v2.tex
bibtex main_v2
pdflatex -interaction=nonstopmode main_v2.tex
pdflatex -interaction=nonstopmode main_v2.tex
```
