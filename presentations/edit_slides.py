import collections
import collections.abc
from pptx import Presentation

prs = Presentation("Prompt_Compression_Engine_v2.pptx")

# 1. Slide 16 (T5 Specialty & Relevance)
s16 = prs.slides[15]
# Find shapes and update text
for shape in s16.shapes:
    if not shape.has_text_frame:
        continue
    text = shape.text
    if "T5-Small" in text:
        shape.text_frame.text = "Why T5? (Text-to-Text Transfer Transformer)"
    elif "Compression Methodology" in text:
        shape.text_frame.text = "Specialty & Relevance"
    elif "60.5 Million" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "• Universal Text-to-Text Architecture"
        shape.text_frame.paragraphs[1].runs[0].text = "• Instruction-Tuned (Flan-T5) out of the box"
        shape.text_frame.paragraphs[2].runs[0].text = "• Perfect for Abstractive Compression via seq2seq rewriting"
    elif "Information dense" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Handles complex task definitions effortlessly"

# 2. Slide 17 (Pipeline Diagram)
s17 = prs.slides[16]
for shape in s17.shapes:
    if not shape.has_text_frame:
        continue
    text = shape.text
    if "Dataset Pipeline" in text:
        shape.text_frame.text = "Data Conversion Pipeline"
    elif "This streamlined pipeline" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "The pipeline synthesizes high-quality ground-truth compression targets for the small model to learn from."
    elif "agentlans dataset" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "CSV Prompts"
    elif "Filtered only" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Teacher Model\n(Llama 3 8B)"
    elif "Generated refined" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Optimized Pairs\n(JSONL)"
    elif "Using raw" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Student Model\n(Flan-T5-Base)"

# 3. Slide 18 (AdamW)
s18 = prs.slides[17]
for shape in s18.shapes:
    if not shape.has_text_frame:
        continue
    text = shape.text
    if "AdamW vs" in text:
        shape.text_frame.text = "The AdamW Optimizer"
    elif "AdamW Bottleneck" in text:
        shape.text_frame.text = "Features & Usage"
    elif "Adafactor Solution" in text:
        shape.text_frame.text = "Relevance to Project"
    elif "Stores two FP32" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "• Decouples weight decay from gradient updates"
        shape.text_frame.paragraphs[1].runs[0].text = "• Standard choice for transformer fine-tuning"
        shape.text_frame.paragraphs[2].runs[0].text = "• Maintains momentum and variance states"
    elif "Low-Rank" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "• Used for initial V1 t5-small tests"
        shape.text_frame.paragraphs[1].runs[0].text = "• Extremely memory intensive (OOM risk on GPU)"
        shape.text_frame.paragraphs[2].runs[0].text = "• Caused batch-size limitations during scaling"
        if len(shape.text_frame.paragraphs) > 3:
            shape.text_frame.paragraphs[3].runs[0].text = ""

# 4. Slide 19 (Adafactor)
s19 = prs.slides[18]
for shape in s19.shapes:
    if not shape.has_text_frame:
        continue
    text = shape.text
    if "AdamW vs" in text:
        shape.text_frame.text = "The Adafactor Optimizer"
    elif "AdamW Bottleneck" in text:
        shape.text_frame.text = "Features & Usage"
    elif "Adafactor Solution" in text:
        shape.text_frame.text = "Relevance to Project"
    elif "Stores two FP32" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "• Designed specifically by Google for T5 models"
        shape.text_frame.paragraphs[1].runs[0].text = "• Drops momentum state to save memory"
        shape.text_frame.paragraphs[2].runs[0].text = "• Factorizes second moment into row/col sums"
    elif "Low-Rank" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "• Crucial for V3 (Flan-T5-Base) scaling"
        shape.text_frame.paragraphs[1].runs[0].text = "• Allows training 250M params on consumer GPUs"
        shape.text_frame.paragraphs[2].runs[0].text = "• Prevented Out-Of-Memory (OOM) crashes"
        if len(shape.text_frame.paragraphs) > 3:
            shape.text_frame.paragraphs[3].runs[0].text = ""

# 5. Slide 20 (Data Comparison)
s20 = prs.slides[19]
for shape in s20.shapes:
    if not shape.has_text_frame:
        continue
    text = shape.text
    if "Empirical Benchmarks" in text:
        shape.text_frame.text = "Generation Quality Comparison"
    elif "Evaluated on the full" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Comparing output quality between the two optimization approaches."
    elif "52.5%" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "AdamW"
    elif "19.7" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Adafactor"
    elif "Token Reduction (Adafactor)" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Hallucination-prone"
    elif "Average Latency" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Concise & Accurate"
    elif "Adafactor achieved slightly" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "AdamW models suffered from abstractive repetition loops."
    elif "Shorter, concise outputs" in text:
        shape.text_frame.paragraphs[0].runs[0].text = "Adafactor implicitly regularized the model, producing shorter, more structured prompts without hallucinations."

prs.save("Prompt_Compression_Engine_v2.pptx")
print("Done editing slides.")
