from pptx import Presentation

prs = Presentation("Prompt_Compression_Engine_v3.pptx")

for slide in prs.slides:
    for shape in slide.shapes:
        if not shape.has_text_frame:
            continue
        for p in shape.text_frame.paragraphs:
            for r in p.runs:
                if "Crucial for V3 (Flan-T5-Base) scaling" in r.text:
                    r.text = "• Crucial for scaling abstractive models effectively"
                if "Allows training 250M params on consumer GPUs" in r.text:
                    r.text = "• Allows significantly larger batch sizes on consumer GPUs"
                if "Student Model\n(Flan-T5-Base)" in r.text:
                    r.text = "Student Model\n(t5-small)"

prs.save("Prompt_Compression_Engine_v3.pptx")
print("Fixed remaining references!")
