const pptxgen = require('pptxgenjs');

let pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; 

const COLOR_PRIMARY = "028090";
const COLOR_SECONDARY = "00A896";
const COLOR_ACCENT = "02C39A";
const COLOR_BG = "FFFFFF";
const COLOR_TEXT = "212121";
const COLOR_MUTED = "555555";
const COLOR_ALERT = "E07A5F"; 

function createContentSlide(pres, title) {
    let slide = pres.addSlide();
    slide.background = { color: COLOR_BG };
    slide.addShape(pres.ShapeType.rect, { x: 0.5, y: 0.4, w: 0.1, h: 0.5, fill: { color: COLOR_PRIMARY } });
    slide.addText(title, {
        x: 0.7, y: 0.3, w: 8.8, h: 0.7,
        color: COLOR_PRIMARY, fontSize: 36, bold: true, fontFace: "Calibri", valign: "middle", margin: 0
    });
    return slide;
}

// Slide 1: Title
let slide1 = pres.addSlide();
slide1.background = { color: COLOR_PRIMARY };
slide1.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 10, h: 5.625, fill: { color: COLOR_PRIMARY } });
slide1.addShape(pres.ShapeType.rect, { x: 0.5, y: 0.5, w: 9, h: 4.625, fill: { color: "000000", transparency: 80 } });

slide1.addText("LLM Prompt Optimization & Compression", {
    x: 1.0, y: 1.5, w: 8.0, h: 1.5,
    color: "FFFFFF", fontSize: 44, bold: true, fontFace: "Calibri", align: "left", margin: 0
});
slide1.addText("Resolving Economic and Technical Bottlenecks in Modern AI", {
    x: 1.0, y: 3.0, w: 8.0, h: 1.0,
    color: COLOR_ACCENT, fontSize: 24, fontFace: "Calibri", align: "left", margin: 0
});

// Slide 2: The Context Crisis
let slide2 = createContentSlide(pres, "The Context Crisis");
slide2.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.5, w: 2.8, h: 3.5, fill: { color: COLOR_SECONDARY } });
slide2.addText("75,000", { x: 0.5, y: 1.8, w: 2.8, h: 1.0, fontSize: 48, color: "FFFFFF", bold: true, align: "center", fontFace: "Calibri", margin: 0 });
slide2.addText("Tokens Per Query\n(15-Turn Loop)", { x: 0.5, y: 2.8, w: 2.8, h: 1.0, fontSize: 18, color: "FFFFFF", align: "center", fontFace: "Calibri", margin: 0 });

slide2.addShape(pres.ShapeType.rect, { x: 3.6, y: 1.5, w: 5.9, h: 1.1, fill: { color: COLOR_BG }, line: { color: COLOR_ALERT, width: 2 } });
slide2.addText("Exponential API Costs", { x: 3.7, y: 1.55, w: 5.7, h: 0.3, fontSize: 18, bold: true, color: COLOR_ALERT, margin: 0 });
slide2.addText("• API providers charge strictly by the token.\n• Operational expenditures scale linearly with application complexity.", { x: 3.7, y: 1.85, w: 5.7, h: 0.7, fontSize: 14, color: COLOR_TEXT, margin: 0, valign: "top" });

slide2.addShape(pres.ShapeType.rect, { x: 3.6, y: 2.7, w: 5.9, h: 1.1, fill: { color: COLOR_BG }, line: { color: COLOR_ALERT, width: 2 } });
slide2.addText("Latency Degradation (TTFT)", { x: 3.7, y: 2.75, w: 5.7, h: 0.3, fontSize: 18, bold: true, color: COLOR_ALERT, margin: 0 });
slide2.addText("• Generation of tokens is autoregressive.\n• Bloated contexts delay the entire response cycle, causing sluggish UX.", { x: 3.7, y: 3.05, w: 5.7, h: 0.7, fontSize: 14, color: COLOR_TEXT, margin: 0, valign: "top" });

slide2.addShape(pres.ShapeType.rect, { x: 3.6, y: 3.9, w: 5.9, h: 1.1, fill: { color: COLOR_BG }, line: { color: COLOR_ALERT, width: 2 } });
slide2.addText("'Lost in the Middle' Phenomenon", { x: 3.7, y: 3.95, w: 5.7, h: 0.3, fontSize: 18, bold: true, color: COLOR_ALERT, margin: 0 });
slide2.addText("• LLMs struggle to extract facts buried deep within massive contexts.\n• Supplying unoptimized, raw text degrades actual reasoning quality.", { x: 3.7, y: 4.25, w: 5.7, h: 0.7, fontSize: 14, color: COLOR_TEXT, margin: 0, valign: "top" });

// Slide 3: Hardware Scaling Limitation
let slide3 = createContentSlide(pres, "Hardware Scaling is Architecturally Flawed");
slide3.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.5, w: 4.2, h: 3.5, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 3 } });
slide3.addText("O(N²)", { x: 0.5, y: 1.7, w: 4.2, h: 0.8, fontSize: 44, bold: true, align: "center", color: COLOR_PRIMARY, margin: 0 });
slide3.addText("Quadratic Self-Attention", { x: 0.5, y: 2.5, w: 4.2, h: 0.4, fontSize: 20, bold: true, align: "center", color: COLOR_TEXT, margin: 0 });
slide3.addText("• Mathematical mechanism scales quadratically.\n• Doubling input tokens requires quadruple the computational power.\n• Forces GPUs to perform billions of wasted calculations on redundant filler words.", { x: 0.7, y: 3.0, w: 3.8, h: 1.8, fontSize: 15, align: "left", color: COLOR_MUTED, valign: "top", margin: 0 });

slide3.addShape(pres.ShapeType.rightArrow, { x: 4.8, y: 3.0, w: 0.4, h: 0.4, fill: { color: COLOR_MUTED } });

slide3.addShape(pres.ShapeType.roundRect, { x: 5.3, y: 1.5, w: 4.2, h: 3.5, fill: { color: COLOR_BG }, line: { color: COLOR_ALERT, width: 3 } });
slide3.addText("GPU OOM", { x: 5.3, y: 1.7, w: 4.2, h: 0.8, fontSize: 40, bold: true, align: "center", color: COLOR_ALERT, margin: 0 });
slide3.addText("KV Cache Exhaustion", { x: 5.3, y: 2.5, w: 4.2, h: 0.4, fontSize: 20, bold: true, align: "center", color: COLOR_TEXT, margin: 0 });
slide3.addText("• LLMs store past calculations in GPU memory.\n• For 100k+ token prompts, the cache footprint outgrows standard VRAM.\n• System is forced to offload to much slower CPU RAM, causing severe latency spikes.", { x: 5.5, y: 3.0, w: 3.8, h: 1.8, fontSize: 15, align: "left", color: COLOR_MUTED, valign: "top", margin: 0 });


// Slide 4: System Architecture
let slide4 = createContentSlide(pres, "System Architecture");
slide4.addText("An intelligent middleware proxy designed to intercept bloated prompts, compress them by over 50% using Small Language Models (SLMs), and forward the lean payload.", { x: 0.5, y: 1.2, w: 9.0, h: 0.8, fontSize: 16, color: COLOR_TEXT, margin: 0 });

slide4.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 2.5, w: 2.0, h: 1.5, fill: { color: COLOR_MUTED } });
slide4.addText("Bloated Input\n(Multi-Agent Loop)", { x: 0.5, y: 2.5, w: 2.0, h: 1.5, fontSize: 16, color: "FFFFFF", align: "center", bold: true, margin: 0 });

slide4.addShape(pres.ShapeType.rightArrow, { x: 2.6, y: 3.0, w: 0.4, h: 0.4, fill: { color: COLOR_PRIMARY } });

slide4.addShape(pres.ShapeType.rect, { x: 3.1, y: 2.0, w: 4.2, h: 2.8, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 3 } });
slide4.addText("Middleware Compression Engine", { x: 3.1, y: 2.1, w: 4.2, h: 0.4, fontSize: 18, color: COLOR_PRIMARY, align: "center", bold: true, margin: 0 });
slide4.addShape(pres.ShapeType.roundRect, { x: 3.3, y: 2.6, w: 3.8, h: 0.8, fill: { color: COLOR_SECONDARY } });
slide4.addText("Stage 1: Lexical Pruning\n(Structural Markdown Strip)", { x: 3.3, y: 2.6, w: 3.8, h: 0.8, fontSize: 14, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide4.addShape(pres.ShapeType.downArrow, { x: 5.0, y: 3.4, w: 0.3, h: 0.3, fill: { color: COLOR_MUTED } });
slide4.addShape(pres.ShapeType.roundRect, { x: 3.3, y: 3.8, w: 3.8, h: 0.8, fill: { color: COLOR_SECONDARY } });
slide4.addText("Stage 2: Semantic Core\n(t5-small + Adafactor)", { x: 3.3, y: 3.8, w: 3.8, h: 0.8, fontSize: 14, color: "FFFFFF", align: "center", bold: true, margin: 0 });

slide4.addShape(pres.ShapeType.rightArrow, { x: 7.4, y: 3.0, w: 0.4, h: 0.4, fill: { color: COLOR_PRIMARY } });

slide4.addShape(pres.ShapeType.roundRect, { x: 7.9, y: 2.5, w: 1.6, h: 1.5, fill: { color: COLOR_ACCENT } });
slide4.addText("Lean Payload\nFrontier LLM", { x: 7.9, y: 2.5, w: 1.6, h: 1.5, fontSize: 16, color: "FFFFFF", align: "center", bold: true, margin: 0 });


// Slide 5: Dataset Pipeline
let slide5 = createContentSlide(pres, "Dataset Pipeline & Architecture");

// Pipeline Step 1
slide5.addShape(pres.ShapeType.roundRect, { x: 0.4, y: 2.3, w: 2.0, h: 1.5, fill: { color: COLOR_PRIMARY } });
slide5.addText("1. Download", { x: 0.4, y: 2.5, w: 2.0, h: 0.4, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide5.addText("HuggingFace\nagentlans dataset", { x: 0.4, y: 3.0, w: 2.0, h: 0.6, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });

slide5.addShape(pres.ShapeType.rightArrow, { x: 2.5, y: 2.8, w: 0.3, h: 0.4, fill: { color: COLOR_MUTED } });

// Pipeline Step 2
slide5.addShape(pres.ShapeType.roundRect, { x: 2.9, y: 2.3, w: 2.0, h: 1.5, fill: { color: COLOR_SECONDARY } });
slide5.addText("2. Extract", { x: 2.9, y: 2.5, w: 2.0, h: 0.4, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide5.addText("Filtered only\nprompt columns", { x: 2.9, y: 3.0, w: 2.0, h: 0.6, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });

slide5.addShape(pres.ShapeType.rightArrow, { x: 5.0, y: 2.8, w: 0.3, h: 0.4, fill: { color: COLOR_MUTED } });

// Pipeline Step 3
slide5.addShape(pres.ShapeType.roundRect, { x: 5.4, y: 2.3, w: 2.0, h: 1.5, fill: { color: COLOR_ACCENT } });
slide5.addText("3. Refine", { x: 5.4, y: 2.5, w: 2.0, h: 0.4, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide5.addText("Generated refined\nprompts using\nLlama Groq 3 8B", { x: 5.4, y: 3.0, w: 2.0, h: 0.6, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });

slide5.addShape(pres.ShapeType.rightArrow, { x: 7.5, y: 2.8, w: 0.3, h: 0.4, fill: { color: COLOR_MUTED } });

// Pipeline Step 4
slide5.addShape(pres.ShapeType.rect, { x: 7.9, y: 1.8, w: 1.8, h: 2.5, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 2 } });
slide5.addText("4. Fine-Tune", { x: 7.9, y: 2.0, w: 1.8, h: 0.4, fontSize: 18, color: COLOR_PRIMARY, align: "center", bold: true, margin: 0 });
slide5.addText("t5-small model", { x: 7.9, y: 2.5, w: 1.8, h: 0.3, fontSize: 14, color: COLOR_TEXT, align: "center", bold: true, margin: 0 });
slide5.addText("AdamW &\nAdafactor", { x: 7.9, y: 3.0, w: 1.8, h: 0.4, fontSize: 13, color: COLOR_MUTED, align: "center", margin: 0 });
slide5.addText("Using raw +\nrefined pairs", { x: 7.9, y: 3.6, w: 1.8, h: 0.4, fontSize: 13, color: COLOR_MUTED, align: "center", margin: 0 });

// Subtext
slide5.addText("This streamlined pipeline prepares and refines the training data before feeding it into the compression engine.", { x: 0.5, y: 4.5, w: 9.0, h: 0.5, fontSize: 16, color: COLOR_TEXT, align: "center", margin: 0 });

// Slide 6: Compression Theory
let slide6 = createContentSlide(pres, "T5-Small & Compression Theory");
slide6.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.5, w: 4.0, h: 3.5, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 2 } });
slide6.addText("t5-small Core", { x: 0.5, y: 1.6, w: 4.0, h: 0.4, fontSize: 22, color: COLOR_PRIMARY, align: "center", bold: true, margin: 0 });
slide6.addText("• 60.5 Million Parameters\n• Bidirectional Encoder: Processes input in both directions for global semantic understanding.\n• Autoregressive Decoder: Employs causal masking to generate target sequences token-by-token.", { x: 0.7, y: 2.2, w: 3.6, h: 2.5, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });

slide6.addShape(pres.ShapeType.rightArrow, { x: 4.6, y: 3.0, w: 0.3, h: 0.3, fill: { color: COLOR_MUTED } });

slide6.addText("Compression Methodology", { x: 5.1, y: 1.5, w: 4.4, h: 0.4, fontSize: 20, color: COLOR_TEXT, bold: true, margin: 0 });
slide6.addText("Lexical Pruning: Strips formatting and filler.\nSemantic Compression: SLMs calculate token perplexity.", { x: 5.1, y: 1.9, w: 4.4, h: 0.8, fontSize: 14, color: COLOR_MUTED, valign: "top", margin: 0 });

slide6.addShape(pres.ShapeType.roundRect, { x: 5.1, y: 2.8, w: 4.4, h: 0.9, fill: { color: COLOR_ACCENT } });
slide6.addText("High Perplexity ➔ KEEP", { x: 5.1, y: 2.9, w: 4.4, h: 0.3, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide6.addText("Information dense; unpredictable tokens", { x: 5.1, y: 3.2, w: 4.4, h: 0.3, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });

slide6.addShape(pres.ShapeType.roundRect, { x: 5.1, y: 4.0, w: 4.4, h: 0.9, fill: { color: COLOR_ALERT } });
slide6.addText("Low Perplexity ➔ DROP", { x: 5.1, y: 4.1, w: 4.4, h: 0.3, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide6.addText("Predictable, redundant filler words", { x: 5.1, y: 4.4, w: 4.4, h: 0.3, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });


// Slide 7: LoRA Fine Tuning
let slide7 = createContentSlide(pres, "LoRA Fine-Tuning");
slide7.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 2.0, w: 4.0, h: 2.5, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 2 } });
slide7.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 2.0, w: 4.0, h: 0.6, fill: { color: COLOR_PRIMARY } });
slide7.addText("Base Model", { x: 0.5, y: 2.0, w: 4.0, h: 0.6, fontSize: 20, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide7.addText("• Loaded pre-trained 't5-small'.\n• Leverages existing grammar and reasoning capabilities.\n• Original model weights are completely frozen.", { x: 0.7, y: 2.8, w: 3.6, h: 1.5, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });

slide7.addShape(pres.ShapeType.mathPlus, { x: 4.6, y: 3.0, w: 0.4, h: 0.4, fill: { color: COLOR_MUTED } });

slide7.addShape(pres.ShapeType.roundRect, { x: 5.2, y: 2.0, w: 4.3, h: 2.5, fill: { color: COLOR_BG }, line: { color: COLOR_SECONDARY, width: 2 } });
slide7.addShape(pres.ShapeType.roundRect, { x: 5.2, y: 2.0, w: 4.3, h: 0.6, fill: { color: COLOR_SECONDARY } });
slide7.addText("LoRA Adapter", { x: 5.2, y: 2.0, w: 4.3, h: 0.6, fontSize: 20, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide7.addText("• Injects trainable adapter matrices into attention layers.\n• Rank r = 8, Alpha = 32.\n• Reduces trainable parameters by over 98%.\n• Lightweight adapter weights dynamically loaded.", { x: 5.4, y: 2.8, w: 3.9, h: 1.5, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });


// Slide 8: Optimizers
let slide8 = createContentSlide(pres, "Optimizers: AdamW vs. Adafactor");
slide8.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.5, w: 4.2, h: 3.5, fill: { color: COLOR_BG }, line: { color: COLOR_ALERT, width: 3 } });
slide8.addText("AdamW Bottleneck", { x: 0.5, y: 1.7, w: 4.2, h: 0.4, fontSize: 22, bold: true, align: "center", color: COLOR_ALERT, margin: 0 });
slide8.addText("• Stores two FP32 states per parameter (Momentum & Variance).\n• Creates extremely high VRAM overhead.\n• Limits the batch size and model scale during training.", { x: 0.7, y: 2.3, w: 3.8, h: 2.0, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });

slide8.addShape(pres.ShapeType.rect, { x: 5.3, y: 1.5, w: 4.2, h: 3.5, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 3 } });
slide8.addText("Adafactor Solution", { x: 5.3, y: 1.7, w: 4.2, h: 0.4, fontSize: 22, bold: true, align: "center", color: COLOR_PRIMARY, margin: 0 });
slide8.addText("• Low-Rank Factorization of the Second Moment.\n• Approximates variance matrix into row and column sums.\n• Reduces variance memory from O(RC) to O(R+C) (99.9% savings).\n• Drops explicit momentum and dynamically scales updates based on RMS norm.", { x: 5.5, y: 2.3, w: 3.8, h: 2.5, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });


// Slide 9: Benchmarks
let slide9 = createContentSlide(pres, "Empirical Benchmarks (RTX 4070)");
slide9.addText("Evaluated on the full 13,338 sample test split (1.67 Million Original Tokens).", { x: 0.5, y: 1.2, w: 9.0, h: 0.5, fontSize: 16, color: COLOR_MUTED, margin: 0 });

slide9.addShape(pres.ShapeType.roundRect, { x: 0.5, y: 1.8, w: 4.2, h: 2.5, fill: { color: COLOR_SECONDARY } });
slide9.addText("52.5%", { x: 0.5, y: 2.0, w: 4.2, h: 0.8, fontSize: 54, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide9.addText("Token Reduction (Adafactor)", { x: 0.5, y: 2.9, w: 4.2, h: 0.4, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide9.addText("Adafactor achieved slightly higher compression than AdamW (51.5%) due to implicit regularization.", { x: 0.7, y: 3.4, w: 3.8, h: 0.8, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });

slide9.addShape(pres.ShapeType.roundRect, { x: 5.3, y: 1.8, w: 4.2, h: 2.5, fill: { color: COLOR_PRIMARY } });
slide9.addText("19.7 ms", { x: 5.3, y: 2.0, w: 4.2, h: 0.8, fontSize: 54, color: COLOR_ACCENT, align: "center", bold: true, margin: 0 });
slide9.addText("Average Latency", { x: 5.3, y: 2.9, w: 4.2, h: 0.4, fontSize: 18, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide9.addText("Shorter, concise outputs require fewer iterations in the autoregressive decoding loop, running 16% faster.", { x: 5.5, y: 3.4, w: 3.8, h: 0.8, fontSize: 14, color: "FFFFFF", align: "center", margin: 0 });


// Slide 10: Production & Future
let slide10 = createContentSlide(pres, "Production Architecture & Future");
slide10.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.5, w: 4.2, h: 3.0, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 2 } });
slide10.addShape(pres.ShapeType.rect, { x: 0.5, y: 1.5, w: 4.2, h: 0.6, fill: { color: COLOR_PRIMARY } });
slide10.addText("Current Middleware", { x: 0.5, y: 1.5, w: 4.2, h: 0.6, fontSize: 20, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide10.addText("• API Gateway Proxy built with FastAPI.\n• Intercepts payloads, compresses via t5-small, and forwards requests.\n• Implements strict latency timeouts (graceful degradation).\n• Utilizes semantic caching for rephrased queries.", { x: 0.7, y: 2.3, w: 3.8, h: 2.0, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });

slide10.addShape(pres.ShapeType.rightArrow, { x: 4.8, y: 2.8, w: 0.4, h: 0.4, fill: { color: COLOR_MUTED } });

slide10.addShape(pres.ShapeType.rect, { x: 5.3, y: 1.5, w: 4.2, h: 3.0, fill: { color: COLOR_BG }, line: { color: COLOR_SECONDARY, width: 2 } });
slide10.addShape(pres.ShapeType.rect, { x: 5.3, y: 1.5, w: 4.2, h: 0.6, fill: { color: COLOR_SECONDARY } });
slide10.addText("Future Roadmap", { x: 5.3, y: 1.5, w: 4.2, h: 0.6, fontSize: 20, color: "FFFFFF", align: "center", bold: true, margin: 0 });
slide10.addText("• Advanced Adapter Modules: Specialized domain adapters (legal, medical, software engineering).\n• Model Context Protocol (MCP) Integration: Seamless, standardized tool-context discovery across multi-agent environments.", { x: 5.5, y: 2.3, w: 3.8, h: 2.0, fontSize: 16, color: COLOR_TEXT, valign: "top", margin: 0 });

// Slide 11: Learning Outcomes
let slide11 = createContentSlide(pres, "Learning Outcomes");

const drawOutcome = (x, y, title, desc) => {
    slide11.addShape(pres.ShapeType.rect, { x: x, y: y, w: 4.2, h: 1.3, fill: { color: COLOR_BG }, line: { color: COLOR_PRIMARY, width: 1 } });
    slide11.addShape(pres.ShapeType.rect, { x: x, y: y, w: 0.1, h: 1.3, fill: { color: COLOR_PRIMARY } });
    slide11.addText(title, { x: x+0.2, y: y+0.1, w: 3.9, h: 0.3, fontSize: 16, color: COLOR_PRIMARY, bold: true, margin: 0 });
    slide11.addText(desc, { x: x+0.2, y: y+0.5, w: 3.9, h: 0.7, fontSize: 13, color: COLOR_TEXT, margin: 0, valign: "top" });
};

drawOutcome(0.5, 1.5, "LLM Fundamentals & Economics", "Mastered autoregressive generation, TTFT, KV cache VRAM exhaustion, and token-based pricing models.");
drawOutcome(0.5, 3.0, "Agentic Context Understanding", "Gained deep insight into how multi-agent loops and tool-execution traces rapidly accumulate context.");
drawOutcome(0.5, 4.5, "Prompt Compression Theory", "Studied hard/soft compression, lexical pruning, and semantic token perplexity (LLMLingua).");

drawOutcome(5.3, 1.5, "Applied ML & NLP Engineering", "Acquired hands-on expertise with HuggingFace ecosystem and Parameter-Efficient Fine-Tuning (PEFT) using LoRA.");
drawOutcome(5.3, 3.0, "Backend Systems & API Middleware", "Built asynchronous REST API proxy architecture with fault tolerance and graceful degradation.");
drawOutcome(5.3, 4.5, "Evaluation & Observability", "Implemented automated evaluation frameworks (LLM-as-a-judge) and calculated mathematical compression ratios.");

pres.writeFile({ fileName: "C:/Users/Shubham/Desktop/Prompt/Prompt_Compression_Engine.pptx" }).then(() => {
    console.log("created");
}).catch(err => {
    console.error("error:", err);
    process.exit(1);
});
