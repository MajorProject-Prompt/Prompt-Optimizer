import os
import sys
import shutil
import zipfile
import subprocess
from xml.dom import minidom
from pptx import Presentation

def build_standalone(source_pptx, target_slide_xml, output_pptx):
    temp_dir = "temp_unpacked"
    if os.path.exists(temp_dir):
        shutil.rmtree(temp_dir)
    
    with zipfile.ZipFile(source_pptx, 'r') as zip_ref:
        zip_ref.extractall(temp_dir)
        
    rels_path = os.path.join(temp_dir, "ppt", "_rels", "presentation.xml.rels")
    doc = minidom.parse(rels_path)
    target_rid = None
    for rel in doc.getElementsByTagName("Relationship"):
        if rel.getAttribute("Target") == f"slides/{target_slide_xml}":
            target_rid = rel.getAttribute("Id")
            break
            
    if not target_rid:
        print(f"Could not find rId for {target_slide_xml}")
        return
        
    pres_path = os.path.join(temp_dir, "ppt", "presentation.xml")
    doc_pres = minidom.parse(pres_path)
    sldIdLst = doc_pres.getElementsByTagName("p:sldIdLst")[0]
    
    for sldId in sldIdLst.getElementsByTagName("p:sldId"):
        if sldId.getAttribute("r:id") != target_rid:
            sldIdLst.removeChild(sldId)
            
    with open(pres_path, "w", encoding="utf-8") as f:
        doc_pres.writexml(f)
        
    subprocess.run([sys.executable, ".agents/skills/pptx/scripts/clean.py", temp_dir], check=True)
    
    if os.path.exists(output_pptx):
        os.remove(output_pptx)
        
    shutil.make_archive("temp_out", "zip", temp_dir)
    os.rename("temp_out.zip", output_pptx)
    shutil.rmtree(temp_dir)
    print(f"Created isolated {output_pptx}")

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

def edit_t5(pptx_file):
    prs = Presentation(pptx_file)
    for slide in prs.slides:
        for shape in slide.shapes:
            shapes_to_check = [shape]
            if shape.shape_type == 6:
                shapes_to_check.extend(shape.shapes)
            for s in shapes_to_check:
                replace_exact_run(s, "AdamW vs", "System Architecture: t5-small")
                replace_exact_run(s, "AdamW Bottleneck", "Paradigm & Core Structure")
                replace_exact_run(s, "Adafactor Solution", "Specs & Integration")
                
                replace_exact_run(s, "Stores two FP32", "• Text-in, text-out Seq2Seq transformer architecture")
                replace_exact_run(s, "Creates extremely high", "• Bidirectional encoder grants global semantic context")
                replace_exact_run(s, "Limits the batch size", "• Autoregressive decoder generates compressed prompts")
                
                replace_exact_run(s, "Low-Rank Factorization", "• 60.5M Parameters, 6 Encoder/Decoder Layers")
                replace_exact_run(s, "Approximates variance matrix", "• Frozen base weights prevent grammar forgetting")
                replace_exact_run(s, "Drops explicit momentum", "• Accelerated via LoRA (r=8) and Adafactor optimizer")
                replace_exact_run(s, "Reduces variance memory", "")
    prs.save(pptx_file)

def edit_adamw(pptx_file):
    prs = Presentation(pptx_file)
    for slide in prs.slides:
        for shape in slide.shapes:
            shapes_to_check = [shape]
            if shape.shape_type == 6:
                shapes_to_check.extend(shape.shapes)
            for s in shapes_to_check:
                replace_exact_run(s, "AdamW vs", "The AdamW Optimizer")
                replace_exact_run(s, "AdamW Bottleneck", "The Flaw in Adam")
                replace_exact_run(s, "Adafactor Solution", "The Decoupled Innovation")
                
                replace_exact_run(s, "Stores two FP32", "• Standard Adam incorrectly combines weight decay in gradients")
                replace_exact_run(s, "Creates extremely high", "• Effective penalty becomes dependent on gradient magnitude")
                replace_exact_run(s, "Limits the batch size", "• Leads to suboptimal regularization and unstable convergence")
                
                replace_exact_run(s, "Low-Rank Factorization", "• AdamW completely decouples weight decay from optimization")
                replace_exact_run(s, "Approximates variance matrix", "• Penalty applied cleanly after adaptive learning rate updates")
                replace_exact_run(s, "Drops explicit momentum", "• The gold standard for stable fine-tuning of Transformers")
                replace_exact_run(s, "Reduces variance memory", "")
    prs.save(pptx_file)

def edit_adafactor(pptx_file):
    prs = Presentation(pptx_file)
    for slide in prs.slides:
        for shape in slide.shapes:
            shapes_to_check = [shape]
            if shape.shape_type == 6:
                shapes_to_check.extend(shape.shapes)
            for s in shapes_to_check:
                replace_exact_run(s, "AdamW vs", "The Adafactor Optimizer")
                replace_exact_run(s, "AdamW Bottleneck", "Memory Efficiency")
                replace_exact_run(s, "Adafactor Solution", "Project Application")
                
                replace_exact_run(s, "Stores two FP32", "• Drops momentum completely to save massive VRAM")
                replace_exact_run(s, "Creates extremely high", "• Factorizes second moment into efficient row/col sums")
                replace_exact_run(s, "Limits the batch size", "• Reduces variance memory footprint by over 99.9%")
                
                replace_exact_run(s, "Low-Rank Factorization", "• Specifically designed by Google for T5-style architectures")
                replace_exact_run(s, "Approximates variance matrix", "• Allowed much larger batch sizes on consumer RTX GPUs")
                replace_exact_run(s, "Drops explicit momentum", "• Achieved superior regularization without OOM crashes")
                replace_exact_run(s, "Reduces variance memory", "")
    prs.save(pptx_file)

if __name__ == "__main__":
    # Slide 12 has a nice 2-column layout. Let's use it for all 3 standalone slides.
    build_standalone("Prompt_Compression_Engine.pptx", "slide12.xml", "T5_Small_Architecture.pptx")
    edit_t5("T5_Small_Architecture.pptx")
    
    build_standalone("Prompt_Compression_Engine.pptx", "slide12.xml", "AdamW_Optimizer.pptx")
    edit_adamw("AdamW_Optimizer.pptx")
    
    build_standalone("Prompt_Compression_Engine.pptx", "slide12.xml", "Adafactor_Optimizer.pptx")
    edit_adafactor("Adafactor_Optimizer.pptx")
    print("All slides built and formatted.")
