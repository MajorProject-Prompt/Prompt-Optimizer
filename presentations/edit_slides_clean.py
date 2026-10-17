import collections
import collections.abc
from pptx import Presentation

prs = Presentation("Prompt_Compression_Engine_Final.pptx")

def replace_exact_run(shape, target, new_text):
    if not shape.has_text_frame:
        return
    for p in shape.text_frame.paragraphs:
        full_text = "".join(r.text for r in p.runs)
        if target in full_text:
            if p.runs:
                p.runs[0].text = new_text
                for r in p.runs[1:]:
                    r.text = ""

for slide in prs.slides:
    for shape in slide.shapes:
        shapes_to_check = [shape]
        if shape.shape_type == 6: # Group
            shapes_to_check.extend(shape.shapes)
            
        for s in shapes_to_check:
            # Titles
            replace_exact_run(s, "T5-Small & Compression Theory", "Why T5? (Text-to-Text Transfer Transformer)")
            replace_exact_run(s, "Compression Methodology", "Specialty & Relevance")
            replace_exact_run(s, "Dataset Pipeline", "Data Conversion Pipeline")
            replace_exact_run(s, "AdamW vs", "The AdamW Optimizer")
            replace_exact_run(s, "AdamW Bottleneck", "Features & Usage")
            replace_exact_run(s, "Adafactor Solution", "Relevance to Project")
            replace_exact_run(s, "Empirical Benchmarks", "Generation Quality Comparison")
            
            # Slide 16 Bullets
            replace_exact_run(s, "60.5 Million", "• Lightweight (60M parameters) and efficient for rapid prototyping")
            replace_exact_run(s, "Bidirectional Encoder", "• Instruction-Tuned out of the box")
            replace_exact_run(s, "Autoregressive Decoder", "• Perfect for Abstractive Compression via seq2seq rewriting")
            replace_exact_run(s, "Information dense", "Handles complex task definitions effortlessly")
            
            # Slide 17 Pipeline
            replace_exact_run(s, "This streamlined pipeline", "The pipeline synthesizes high-quality ground-truth compression targets for the small model to learn from.")
            replace_exact_run(s, "agentlans dataset", "CSV Prompts")
            replace_exact_run(s, "Filtered only", "Teacher Model (Llama 3 8B)")
            replace_exact_run(s, "Generated refined", "Optimized Pairs (JSONL)")
            replace_exact_run(s, "Using raw", "Student Model (t5-small)")
            
            # Slide 18/19 Bullets
            replace_exact_run(s, "Stores two FP32", "• Decouples weight decay from gradient updates")
            replace_exact_run(s, "Creates extremely high", "• Standard choice for transformer fine-tuning")
            replace_exact_run(s, "Limits the batch size", "• Maintains momentum and variance states")
            
            replace_exact_run(s, "Low-Rank Factorization", "• Used for initial V1 t5-small tests")
            replace_exact_run(s, "Approximates variance matrix", "• Extremely memory intensive (OOM risk on GPU)")
            replace_exact_run(s, "Drops explicit momentum", "• Caused batch-size limitations during scaling")
            replace_exact_run(s, "Reduces variance memory", "")
            
            # Slide 20 Bullets
            replace_exact_run(s, "Evaluated on the full", "Comparing output quality between the two optimization approaches.")
            replace_exact_run(s, "52.5%", "AdamW")
            replace_exact_run(s, "19.7 ms", "Adafactor")
            replace_exact_run(s, "Token Reduction", "Hallucination-prone")
            replace_exact_run(s, "Average Latency", "Concise & Accurate")
            replace_exact_run(s, "Adafactor achieved slightly", "AdamW models suffered from abstractive repetition loops.")
            replace_exact_run(s, "Shorter, concise outputs", "Adafactor implicitly regularized the model, producing shorter, more structured prompts without hallucinations.")

# Fix Adafactor slide (Slide 19)
s19 = prs.slides[18]
for shape in s19.shapes:
    shapes_to_check = [shape]
    if shape.shape_type == 6:
        shapes_to_check.extend(shape.shapes)
    for s in shapes_to_check:
        replace_exact_run(s, "The AdamW Optimizer", "The Adafactor Optimizer")
        replace_exact_run(s, "Decouples weight decay", "• Designed specifically by Google for T5 models")
        replace_exact_run(s, "Standard choice for transformer", "• Drops momentum state to save memory")
        replace_exact_run(s, "Maintains momentum and variance", "• Factorizes second moment into row/col sums")
        replace_exact_run(s, "Used for initial V1", "• Crucial for scaling abstractive models effectively")
        replace_exact_run(s, "Extremely memory intensive", "• Allows significantly larger batch sizes on consumer GPUs")
        replace_exact_run(s, "Caused batch-size limitations", "• Prevented Out-Of-Memory (OOM) crashes")

prs.save("Prompt_Compression_Engine_Final.pptx")
print("Done editing slides super cleanly.")
