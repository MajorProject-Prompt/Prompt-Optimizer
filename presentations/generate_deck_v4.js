const pptxgen = require('pptxgenjs');

let pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10" x 5.625"

const COLOR_PRIMARY = "028090";
const COLOR_SECONDARY = "00A896";
const COLOR_ACCENT = "02C39A";
const COLOR_BG = "FFFFFF";
const COLOR_CARD = "F8F9FA";
const COLOR_TEXT = "212121";
const COLOR_MUTED = "555555";
const COLOR_ALERT = "E07A5F";

function createContentSlide(pres, title) {
    let slide = pres.addSlide();
    slide.background = { color: COLOR_BG };
    slide.addShape(pres.ShapeType.rect, { x: 0.5, y: 0.4, w: 0.1, h: 0.5, fill: { color: COLOR_PRIMARY } });
    slide.addText(title, {
        x: 0.7, y: 0.3, w: 8.8, h: 0.7,
        color: COLOR_PRIMARY, fontSize: 32, bold: true, fontFace: "Calibri", valign: "middle", margin: 0
    });
    return slide;
}

// ==========================================
// Slide 1: Title Slide
// ==========================================
let slide1 = pres.addSlide();
slide1.background = { color: COLOR_PRIMARY };
slide1.addShape(pres.ShapeType.rect, { x: 0.5, y: 0.5, w: 9.0, h: 4.625, fill: { color: "000000", transparency: 80 } });

slide1.addText("Dual-Stage Prompt Optimization & Compression", {
    x: 1.0, y: 1.2, w: 8.0, h: 1.2,
    color: "FFFFFF", fontSize: 38, bold: true, fontFace: "Calibri", align: "left", margin: 0
});
slide1.addText("Combining Token-Oriented Object Notation (TOON) with Fine-Tuned Small Language Models", {
    x: 1.0, y: 2.5, w: 8.0, h: 0.8,
    color: COLOR_ACCENT, fontSize: 20, fontFace: "Calibri", align: "left", margin: 0
});
slide1.addText("Shubham Jain | Department of Computer Science & Engineering\nJK Lakshmipat University, Jaipur, India", {
    x: 1.0, y: 3.8, w: 8.0, h: 0.8,
    color: "FFFFFF", fontSize: 16, fontFace: "Calibri", align: "left", margin: 0
});

// ==========================================
// Slide 2: The Context Crisis
// ==========================================
let slide2 = createContentSlide(pres, "The Frontier LLM Context Crisis");
slide2.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.4, w: 2.8, h: 3.6, fill: { color: COLOR_SECONDARY } });
slide2.addText("75,000+", { x: 0.5, y: 1.7, w: 2.8, h: 1.0, fontSize: 44, color: "FFFFFF", bold: true, align: "center", fontFace: "Calibri", margin: 0 });
slide2.addText("Tokens Per Query\n(Multi-Turn Agents)", { x: 0.5, y: 2.8, w: 2.8, h: 1.0, fontSize: 18, color: "FFFFFF", align: "center", fontFace: "Calibri", margin: 0 });

slide2.addShape(pres.ShapeType.rect, { x: 3.6, y: 1.4, w: 5.9, h: 1.1, fill: { color: COLOR_CARD }, line: { color: COLOR_ALERT, width: 2 } });
slide2.addText("Linear Cost Scaling", { x: 3.8, y: 1.45, w: 5.5, h: 0.3, fontSize: 17, bold: true, color: COLOR_ALERT, margin: 0 });
slide2.addText("• Commercial APIs bill per input and output token.\n• Uncompressed context inflates monthly operational expenditures linearly.", { x: 3.8, y: 1.75, w: 5.5, h: 0.65, fontSize: 13, color: COLOR_TEXT, margin: 0, valign: "top" });

slide2.addShape(pres.ShapeType.rect, { x: 3.6, y: 2.65, w: 5.9, h: 1.1, fill: { color: COLOR_CARD }, line: { color: COLOR_ALERT, width: 2 } });
slide2.addText("Latency Degradation (TTFT)", { x: 3.8, y: 2.7, w: 5.5, h: 0.3, fontSize: 17, bold: true, color: COLOR_ALERT, margin: 0 });
slide2.addText("• Autoregressive decoding scales with input size.\n• Bloated prompts delay Time-To-First-Token, degrading interactive UX.", { x: 3.8, y: 3.0, w: 5.5, h: 0.65, fontSize: 13, color: COLOR_TEXT, margin: 0, valign: "top" });

slide2.addShape(pres.ShapeType.rect, { x: 3.6, y: 3.9, w: 5.9, h: 1.1, fill: { color: COLOR_CARD }, line: { color: COLOR_ALERT, width: 2 } });
slide2.addText("'Lost in the Middle' Phenomenon", { x: 3.8, y: 3.95, w: 5.5, h: 0.3, fontSize: 17, bold: true, color: COLOR_ALERT, margin: 0 });
slide2.addText("• Long prompts cause models to overlook salient details in middle spans.\n• Context bloat harms reasoning precision and factual fidelity.", { x: 3.8, y: 4.25, w: 5.5, h: 0.65, fontSize: 13, color: COLOR_TEXT, margin: 0, valign: "top" });

// ==========================================
// Slide 3: Hardware Bottlenecks
// ==========================================
let slide3 = createContentSlide(pres, "Hardware Bottlenecks: Attention & KV Cache");
slide3.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.4, w: 4.2, h: 3.6, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 2 } });
slide3.addText("Quadratic Attention Scaling", { x: 0.5, y: 1.6, w: 4.2, h: 0.4, fontSize: 19, bold: true, align: "center", color: COLOR_PRIMARY, margin: 0 });
slide3.addText("O(N²)", { x: 0.5, y: 2.2, w: 4.2, h: 0.8, fontSize: 44, bold: true, align: "center", color: COLOR_ALERT, margin: 0 });
slide3.addText("• Self-attention compute and memory scale quadratically with length N.\n• Doubling context quadruples internal attention matrices.\n• Creates severe hardware bottlenecks on datacenter GPUs.", { x: 0.7, y: 3.1, w: 3.8, h: 1.7, fontSize: 14, color: COLOR_TEXT, margin: 0, valign: "top" });

slide3.addShape(pres.ShapeType.roundRect, { x: 5.3, y: 1.4, w: 4.2, h: 3.6, fill: { color: COLOR_BG }, line: { color: COLOR_SECONDARY, width: 2 } });
slide3.addText("KV Cache Exhaustion", { x: 5.3, y: 1.6, w: 4.2, h: 0.4, fontSize: 19, bold: true, align: "center", color: COLOR_SECONDARY, margin: 0 });
slide3.addText("VRAM Clamping", { x: 5.3, y: 2.2, w: 4.2, h: 0.8, fontSize: 32, bold: true, align: "center", color: COLOR_SECONDARY, margin: 0 });
slide3.addText("• Key-Value activations must be stored across generation steps.\n• Long contexts starve GPU High-Bandwidth Memory (HBM).\n• Caps concurrent serving capacity and inflates cloud infrastructure costs.", { x: 5.5, y: 3.1, w: 3.8, h: 1.7, fontSize: 14, color: COLOR_TEXT, margin: 0, valign: "top" });

// ==========================================
// Slide 4: Dual-Stage Architecture Overview
// ==========================================
let slide4 = createContentSlide(pres, "The Dual-Stage Architecture Overview");
slide4.addText("Decouples structured data context from natural language instructional rewriting.", { x: 0.5, y: 1.15, w: 9.0, h: 0.4, fontSize: 15, color: COLOR_MUTED, margin: 0 });

slide4.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.65, w: 2.8, h: 3.4, fill: { color: COLOR_CARD }, line: { color: COLOR_MUTED, width: 1.5 } });
slide4.addText("1. Raw Prompt Input", { x: 0.5, y: 1.85, w: 2.8, h: 0.4, fontSize: 17, bold: true, align: "center", color: COLOR_PRIMARY, margin: 0 });
slide4.addText("• User query: Vague or verbose prose.\n• Data payload: Bloated JSON tables or records.\n• Problem: Passing 400+ token JSON into local SLM truncates at 256 tokens.", { x: 0.7, y: 2.35, w: 2.4, h: 2.4, fontSize: 13, color: COLOR_TEXT, margin: 0, valign: "top" });

slide4.addShape(pres.ShapeType.roundRect, { x: 3.6, y: 1.65, w: 2.8, h: 3.4, fill: { color: COLOR_PRIMARY } });
slide4.addText("2. Dual-Stage Middleware", { x: 3.6, y: 1.85, w: 2.8, h: 0.4, fontSize: 17, bold: true, align: "center", color: "FFFFFF", margin: 0 });
slide4.addText("• Stage 1 (TOON): Deterministic compression of JSON (30-60% savings).\n• Stage 2 (SLM): Fine-tuned Flan-T5 rewrites instructions in <35ms.\n• Reassembles dense payload.", { x: 3.8, y: 2.35, w: 2.4, h: 2.4, fontSize: 13, color: "FFFFFF", margin: 0, valign: "top" });

slide4.addShape(pres.ShapeType.roundRect, { x: 6.7, y: 1.65, w: 2.8, h: 3.4, fill: { color: COLOR_SECONDARY } });
slide4.addText("3. Frontier Model", { x: 6.7, y: 1.85, w: 2.8, h: 0.4, fontSize: 17, bold: true, align: "center", color: "FFFFFF", margin: 0 });
slide4.addText("• Dispatches compact prompt to Google Gemini 2.5 Flash.\n• Input token volume cut in half.\n• Zero sequence truncation.\n• Faster response with lower API billing.", { x: 6.9, y: 2.35, w: 2.4, h: 2.4, fontSize: 13, color: "FFFFFF", margin: 0, valign: "top" });

// ==========================================
// Slide 5: Optimizer Mathematics (AdamW vs Adafactor)
// ==========================================
let slide5 = createContentSlide(pres, "Optimizer Memory: Adafactor's 580x Savings");
slide5.addText("Overcoming the VRAM bottleneck for continuous local SLM fine-tuning.", { x: 0.5, y: 1.15, w: 9.0, h: 0.4, fontSize: 15, color: COLOR_MUTED, margin: 0 });

slide5.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.65, w: 4.2, h: 3.4, fill: { color: COLOR_BG }, line: { color: COLOR_ALERT, width: 2 } });
slide5.addText("Standard AdamW", { x: 0.5, y: 1.85, w: 4.2, h: 0.4, fontSize: 20, bold: true, align: "center", color: COLOR_ALERT, margin: 0 });
slide5.addText("• Full 2nd-moment matrix: O(R × C).\n• Stores momentum + variance for every weight.\n• Memory: 8 bytes per parameter.\n• On T5-Small: 484 MB state memory.\n• Leaves minimal headroom for large batch sizes.", { x: 0.7, y: 2.4, w: 3.8, h: 2.4, fontSize: 14, color: COLOR_TEXT, valign: "top", margin: 0 });

slide5.addShape(pres.ShapeType.rect, { x: 5.3, y: 1.65, w: 4.2, h: 3.4, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 3 } });
slide5.addText("Adafactor (Sublinear Factorization)", { x: 5.3, y: 1.85, w: 4.2, h: 0.4, fontSize: 20, bold: true, align: "center", color: COLOR_PRIMARY, margin: 0 });
slide5.addText("• Rank-1 factorization: V ≈ r · cᵀ / 1ᵀ · r.\n• Reduces 2nd-moment memory to O(R + C).\n• On T5-Small: ~835 KB state memory (580x savings!).\n• Reached lower loss (0.763 vs 1.079).\n• Enables on-device continuous training on consumer GPUs.", { x: 5.5, y: 2.4, w: 3.8, h: 2.4, fontSize: 14, color: COLOR_TEXT, valign: "top", margin: 0 });

// ==========================================
// Slide 6: Model Scaling: Flan-T5 vs. T5-Small
// ==========================================
let slide6 = createContentSlide(pres, "SLM Scaling: Flan-T5-Base vs. T5-Small");
slide6.addText("Evaluated across the full 13,338 held-out test prompts on an NVIDIA RTX 4070 GPU.", { x: 0.5, y: 1.15, w: 9.0, h: 0.4, fontSize: 15, color: COLOR_MUTED, margin: 0 });

slide6.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.65, w: 4.2, h: 3.4, fill: { color: COLOR_CARD }, line: { color: COLOR_PRIMARY, width: 2 } });
slide6.addText("T5-Small (60.5M Params)", { x: 0.5, y: 1.85, w: 4.2, h: 0.4, fontSize: 19, bold: true, align: "center", color: COLOR_PRIMARY, margin: 0 });
slide6.addText("• Aggregate Token Reduction: 52.47%\n• Mean Latency: 34.94 ms/item\n• Head-to-Head Win Rate: 23.0% (3,062 / 13,338)\n• Fast, lightweight, but occasionally repeats phrases.", { x: 0.7, y: 2.4, w: 3.8, h: 2.4, fontSize: 14, color: COLOR_TEXT, valign: "top", margin: 0 });

slide6.addShape(pres.ShapeType.roundRect, { x: 5.3, y: 1.65, w: 4.2, h: 3.4, fill: { color: COLOR_PRIMARY } });
slide6.addText("Flan-T5-Base (247.6M Params)", { x: 5.3, y: 1.85, w: 4.2, h: 0.4, fontSize: 19, bold: true, align: "center", color: "FFFFFF", margin: 0 });
slide6.addText("• 4.09x Parameter Scale\n• Aggregate Token Reduction: 53.47%\n• Head-to-Head Win Rate: 76.3% (10,173 / 13,338 wins!)\n• Mean Latency: 123.33 ms/item\n• Superb instruction adherence and contextual clarity.", { x: 5.5, y: 2.4, w: 3.8, h: 2.4, fontSize: 14, color: "FFFFFF", valign: "top", margin: 0 });

// ==========================================
// Slide 7: Stage 1 Engine: TOON Structured Compression
// ==========================================
let slide7 = createContentSlide(pres, "Stage 1: TOON Structured Compression");
slide7.addText("Token-Oriented Object Notation eliminates JSON structural bloat without data loss.", { x: 0.5, y: 1.15, w: 9.0, h: 0.4, fontSize: 15, color: COLOR_MUTED, margin: 0 });

slide7.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.65, w: 2.8, h: 3.4, fill: { color: COLOR_SECONDARY } });
slide7.addText("52.28%", { x: 0.5, y: 2.0, w: 2.8, h: 0.8, fontSize: 48, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide7.addText("Aggregate Token Savings", { x: 0.5, y: 2.9, w: 2.8, h: 0.4, fontSize: 16, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide7.addText("1,161 → 554 Tokens across benchmark schemas", { x: 0.7, y: 3.5, w: 2.4, h: 1.2, fontSize: 13, color: "FFFFFF", align: "center", margin: 0 });

slide7.addShape(pres.ShapeType.rect, { x: 3.6, y: 1.65, w: 5.9, h: 1.0, fill: { color: COLOR_CARD }, line: { color: COLOR_PRIMARY, width: 1 } });
slide7.addText("Tabular Record Compression (56% - 60% Savings)", { x: 3.8, y: 1.75, w: 5.5, h: 0.3, fontSize: 15, bold: true, color: COLOR_PRIMARY, margin: 0 });
slide7.addText("`key[N]{col1,col2}:` declares schema once, replacing repetitive JSON keys with CSV rows.", { x: 3.8, y: 2.05, w: 5.5, h: 0.5, fontSize: 13, color: COLOR_TEXT, margin: 0 });

slide7.addShape(pres.ShapeType.rect, { x: 3.6, y: 2.85, w: 5.9, h: 1.0, fill: { color: COLOR_CARD }, line: { color: COLOR_PRIMARY, width: 1 } });
slide7.addText("Primitive Lists & Indentation (30% - 36% Savings)", { x: 3.8, y: 2.95, w: 5.5, h: 0.3, fontSize: 15, bold: true, color: COLOR_PRIMARY, margin: 0 });
slide7.addText("Serializes arrays inline (`key[N]: a,b,c`) and drops curly braces/quotes from nested dicts.", { x: 3.8, y: 3.25, w: 5.5, h: 0.5, fontSize: 13, color: COLOR_TEXT, margin: 0 });

slide7.addShape(pres.ShapeType.rect, { x: 3.6, y: 4.05, w: 5.9, h: 1.0, fill: { color: COLOR_CARD }, line: { color: COLOR_SECONDARY, width: 1 } });
slide7.addText("T5 Receptive Field Protection", { x: 3.8, y: 4.15, w: 5.5, h: 0.3, fontSize: 15, bold: true, color: COLOR_SECONDARY, margin: 0 });
slide7.addText("Shields the 256-token Seq2Seq limit from data overflow while preserving 100% schema fidelity.", { x: 3.8, y: 4.45, w: 5.5, h: 0.5, fontSize: 13, color: COLOR_TEXT, margin: 0 });

// ==========================================
// Slide 8: Production Gateway Architecture
// ==========================================
let slide8 = createContentSlide(pres, "Production Gateway & Observability");
slide8.addText("Full REST API middleware implementation in FastAPI with downstream Gemini proxy.", { x: 0.5, y: 1.15, w: 9.0, h: 0.4, fontSize: 15, color: COLOR_MUTED, margin: 0 });

slide8.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.65, w: 4.2, h: 3.4, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 2 } });
slide8.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.65, w: 4.2, h: 0.6, fill: { color: COLOR_PRIMARY } });
slide8.addText("FastAPI Middleware (main.py)", { x: 0.5, y: 1.65, w: 4.2, h: 0.6, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide8.addText("• POST /optimize: Token savings metrics & rewrite preview.\n• POST /chat: Live dual-stage dispatch to Gemini 2.5 Flash.\n• GET /health: Health monitoring and automated fallback.\n• Model-agnostic: Transparent drop-in proxy for any LLM API.", { x: 0.7, y: 2.4, w: 3.8, h: 2.4, fontSize: 14, color: COLOR_TEXT, valign: "top", margin: 0 });

slide8.addShape(pres.ShapeType.rect, { x: 5.3, y: 1.65, w: 4.2, h: 3.4, fill: { color: COLOR_BG }, line: { color: COLOR_SECONDARY, width: 2 } });
slide8.addShape(pres.ShapeType.rect, { x: 5.3, y: 1.65, w: 4.2, h: 0.6, fill: { color: COLOR_SECONDARY } });
slide8.addText("Testing & Engineering Rigor", { x: 5.3, y: 1.65, w: 4.2, h: 0.6, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide8.addText("• 40/40 Passing Unit & Integration Tests (pytest in 5.28s).\n• Validated TOON tabular encoding, decoding & roundtrip.\n• Validated model prefix adaptation across T5 and Flan-T5.\n• Validated model registry accuracy in models.md.", { x: 5.5, y: 2.4, w: 3.8, h: 2.4, fontSize: 14, color: COLOR_TEXT, valign: "top", margin: 0 });

// ==========================================
// Slide 9: Academic Publication
// ==========================================
let slide9 = createContentSlide(pres, "Academic Publication & Research Asset");
slide9.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.5, w: 9.0, h: 3.6, fill: { color: COLOR_CARD }, line: { color: COLOR_PRIMARY, width: 2 } });

slide9.addText("Scientific Research Paper (8 Pages, Compiled PDF)", {
    x: 0.8, y: 1.7, w: 8.4, h: 0.4, fontSize: 20, bold: true, color: COLOR_PRIMARY, margin: 0
});
slide9.addText("Title: Dual-Stage Prompt Optimization and Compression for Large Language Models:\n       Combining Token-Oriented Object Notation with Fine-Tuned Small Language Models", {
    x: 0.8, y: 2.2, w: 8.4, h: 0.7, fontSize: 15, bold: true, color: COLOR_TEXT, margin: 0
});
slide9.addText("Author: Shubham Jain | JK Lakshmipat University, Jaipur, India (shubhamjain5396.tis@gmail.com)", {
    x: 0.8, y: 3.0, w: 8.4, h: 0.35, fontSize: 14, color: COLOR_MUTED, margin: 0
});
slide9.addText("• Taxonomy: Categorizes prompt compression from 2020 to 2025 (Extractive, Abstractive, Soft Prompts, Optimization).\n• Formal Theory: Formulates compression ratio, semantic equivalence, and unit token economics.\n• Empirical Validation: Compares LoRA, AdamW, Adafactor, and Flan-T5 on 13,338 held-out GPU samples.\n• Open Artifacts: Fully compiled PDF (review_paper/main.pdf) with resolved BibTeX references.", {
    x: 0.8, y: 3.45, w: 8.4, h: 1.4, fontSize: 13, color: COLOR_TEXT, margin: 0, valign: "top"
});

// ==========================================
// Slide 10: Executive Summary & Outcomes
// ==========================================
let slide10 = createContentSlide(pres, "Executive Summary & Project Outcomes");
const drawOutcome = (x, y, title, desc) => {
    slide10.addShape(pres.ShapeType.rect, { x: x, y: y, w: 4.2, h: 1.1, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 1 } });
    slide10.addShape(pres.ShapeType.rect, { x: x, y: y, w: 0.1, h: 1.1, fill: { color: COLOR_PRIMARY } });
    slide10.addText(title, { x: x+0.2, y: y+0.08, w: 3.9, h: 0.28, fontSize: 15, color: COLOR_PRIMARY, bold: true, margin: 0 });
    slide10.addText(desc, { x: x+0.2, y: y+0.42, w: 3.9, h: 0.62, fontSize: 12, color: COLOR_TEXT, margin: 0, valign: "top" });
};

drawOutcome(0.5, 1.5, "LLM Economics & Context Limits", "Mastered KV cache scaling, autoregressive TTFT bottlenecks, and token unit economics.");
drawOutcome(0.5, 2.8, "Knowledge Distillation at Scale", "Distilled 66,468 prompt pairs using LLaMA-3-Groq-8B and DeepSeek R1 anticipatory prompts.");
drawOutcome(0.5, 4.1, "Optimizer State Mathematics", "Demonstrated Adafactor sublinear rank-1 factorization yielding 580x state memory reduction.");

drawOutcome(5.3, 1.5, "Dual-Stage TOON Architecture", "Engineered custom structured data compression achieving 52.28% token reduction.");
drawOutcome(5.3, 2.8, "Large-Scale GPU Benchmarking", "Executed 13,338-sample batched GPU benchmarks with FP16/BF16 tensor cores on RTX 4070.");
drawOutcome(5.3, 4.1, "Academic Publication & Engineering", "Authored comprehensive 8-page research paper and built fully-tested production FastAPI service.");

let outPath = "C:/Users/Shubham/Desktop/Prompt/presentations/Prompt_Compression_Engine_Final.pptx";
pres.writeFile({ fileName: outPath }).then(() => {
    console.log("Successfully generated:", outPath);
}).catch(err => {
    console.error("Error generating presentation:", err);
    process.exit(1);
});
