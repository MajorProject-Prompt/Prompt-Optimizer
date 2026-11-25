const pptxgen = require('pptxgenjs');
const path = require('path');

let pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10" x 5.625"

// ==========================================
// Professional Design Tokens (Teal Trust Palette)
// ==========================================
const C_DARK_BG    = "0A2540"; // Deep Midnight Navy/Teal for title & conclusion
const C_LIGHT_BG   = "FFFFFF"; // Crisp White canvas
const C_CARD_BG    = "F8FAFC"; // Ultra-clean card fill
const C_CARD_BORDER= "E2E8F0"; // Subtle card outline
const C_PRIMARY    = "028090"; // Dominant Teal (60-70% weight)
const C_SECONDARY  = "00A896"; // Deep Seafoam
const C_ACCENT     = "02C39A"; // Vibrant Mint accent
const C_ALERT      = "E07A5F"; // Warm Terracotta / Alert
const C_ALERT_LIGHT= "FFF5F2"; // Alert card background
const C_ALERT_BORDER="F4A261"; // Alert border
const C_TEXT_DARK  = "1E293B"; // Dark Slate for high contrast headers & body
const C_TEXT_MUTED = "64748B"; // Cool Slate for secondary captions
const C_WHITE      = "FFFFFF"; // Pure White

// Helper to create standardized content slides with clean typography & spacing
function createStandardSlide(pres, title, subtitle) {
    let slide = pres.addSlide();
    slide.background = { color: C_LIGHT_BG };

    // Slide Header Title (no accent lines under titles - adhering to design guidelines)
    slide.addText(title, {
        x: 0.6, y: 0.35, w: 8.8, h: 0.45,
        color: C_PRIMARY, fontSize: 24, bold: true, fontFace: "Calibri", margin: 0, valign: "top"
    });

    if (subtitle) {
        slide.addText(subtitle, {
            x: 0.6, y: 0.82, w: 8.8, h: 0.30,
            color: C_TEXT_MUTED, fontSize: 13, fontFace: "Calibri", margin: 0, valign: "top"
        });
    }

    return slide;
}

// =========================================================================
// SLIDE 1: Title Slide (Dark Theme for "Sandwich" Structure)
// =========================================================================
{
    let slide = pres.addSlide();
    slide.background = { color: C_DARK_BG };

    // Decorative subtle backdrop panel
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.5, y: 0.4, w: 9.0, h: 4.825,
        fill: { color: "112E4A" }, line: { color: "1E4063", width: 1 }, rectRadius: 0.15
    });

    // Academic Badge
    slide.addShape(pres.ShapeType.roundRect, {
        x: 1.0, y: 0.8, w: 3.8, h: 0.38,
        fill: { color: "028090", transparency: 20 }, line: { color: C_ACCENT, width: 1 }, rectRadius: 0.08
    });
    slide.addText("END-TERM MAJOR PROJECT DEFENSE", {
        x: 1.0, y: 0.8, w: 3.8, h: 0.38,
        color: C_ACCENT, fontSize: 11, bold: true, fontFace: "Calibri", align: "center", valign: "middle", margin: 0
    });

    // Main Title
    slide.addText("Dual-Stage Prompt Optimization\nand Compression for Frontier LLMs", {
        x: 1.0, y: 1.45, w: 8.0, h: 1.35,
        color: C_WHITE, fontSize: 34, bold: true, fontFace: "Calibri", align: "left", margin: 0
    });

    // Subtitle
    slide.addText("Combining Token-Oriented Object Notation (TOON) with Fine-Tuned Small Language Models", {
        x: 1.0, y: 2.95, w: 8.0, h: 0.5,
        color: "94A3B8", fontSize: 16, fontFace: "Calibri", align: "left", margin: 0
    });

    // Author & Institutional Metadata Card
    slide.addShape(pres.ShapeType.roundRect, {
        x: 1.0, y: 3.75, w: 8.0, h: 1.15,
        fill: { color: "0B2239" }, line: { color: "1E3A5F", width: 1 }, rectRadius: 0.1
    });

    slide.addText("Candidate: Shubham Jain", {
        x: 1.3, y: 3.90, w: 4.0, h: 0.35,
        color: C_WHITE, fontSize: 15, bold: true, fontFace: "Calibri", margin: 0
    });
    slide.addText("Department of Computer Science & Engineering\nJK Lakshmipat University, Jaipur, India", {
        x: 1.3, y: 4.25, w: 4.5, h: 0.55,
        color: "CBD5E1", fontSize: 12, fontFace: "Calibri", margin: 0
    });

    slide.addText("Scope: End-Term Project Defense\nDate: October 2026", {
        x: 5.6, y: 4.05, w: 3.2, h: 0.65,
        color: C_ACCENT, fontSize: 13, bold: true, fontFace: "Calibri", align: "right", margin: 0
    });

    slide.addNotes("Good morning esteemed faculty and evaluation committee. Today I present the end-term defense of my major project: Dual-Stage Prompt Optimization and Compression for Large Language Models, detailing the journey from our initial mid-term proof of concept to a fully realized production engine with empirical benchmarks.");
}

// =========================================================================
// SLIDE 2: Problem Definition: The Frontier LLM Context Crisis
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "The Frontier LLM Context Crisis",
        "Multi-turn agentic workflows generate massive prompts that trigger severe architectural and economic bottlenecks."
    );

    // Left Stat Card: The Context Explosion
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.3, w: 2.7, h: 3.9,
        fill: { color: C_PRIMARY }, rectRadius: 0.15
    });
    slide.addText("75,000+", {
        x: 0.6, y: 1.6, w: 2.7, h: 0.8,
        fontSize: 42, color: C_WHITE, bold: true, align: "center", fontFace: "Calibri", margin: 0
    });
    slide.addText("Tokens Per Query", {
        x: 0.6, y: 2.45, w: 2.7, h: 0.35,
        fontSize: 16, color: C_ACCENT, bold: true, align: "center", fontFace: "Calibri", margin: 0
    });
    slide.addText("Modern 15-turn agentic loops accumulate system instructions, tool returns, and database schemas, inflating prompt sizes to unprecedented volumes.", {
        x: 0.85, y: 2.95, w: 2.2, h: 2.0,
        fontSize: 12, color: "E2E8F0", align: "center", fontFace: "Calibri", margin: 0
    });

    // Middle Card: Hardware Bottlenecks
    slide.addShape(pres.ShapeType.roundRect, {
        x: 3.5, y: 1.3, w: 2.9, h: 3.9,
        fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1.5 }, rectRadius: 0.15
    });
    slide.addText("Hardware Bottlenecks", {
        x: 3.7, y: 1.55, w: 2.5, h: 0.35,
        fontSize: 17, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Quadratic Attention O(N²):\n", options: { bold: true, color: C_ALERT, fontSize: 13, breakLine: false } },
        { text: "Self-attention compute and memory scale quadratically with sequence length N, quadrupling compute when context doubles.\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "KV Cache Exhaustion:\n", options: { bold: true, color: C_ALERT, fontSize: 13, breakLine: false } },
        { text: "Storing Key-Value states across autoregressive steps exhausts GPU High-Bandwidth Memory (HBM), throttling concurrency and driving up hosting costs.", options: { color: C_TEXT_DARK, fontSize: 12 } }
    ], { x: 3.7, y: 2.0, w: 2.5, h: 3.0, margin: 0, valign: "top" });

    // Right Card: Operational Economics & Lost in the Middle
    slide.addShape(pres.ShapeType.roundRect, {
        x: 6.6, y: 1.3, w: 2.8, h: 3.9,
        fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1.5 }, rectRadius: 0.15
    });
    slide.addText("Economic & Quality Decay", {
        x: 6.8, y: 1.55, w: 2.4, h: 0.35,
        fontSize: 17, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Linear Cost Inflation:\n", options: { bold: true, color: C_ALERT, fontSize: 13, breakLine: false } },
        { text: "Frontier APIs charge strictly per input token, turning agentic workflows into unsustainable cost centers.\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Latency Degradation (TTFT):\n", options: { bold: true, color: C_ALERT, fontSize: 13, breakLine: false } },
        { text: "Autoregressive decoding delays Time-To-First-Token on long prompts.\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "'Lost in the Middle':\n", options: { bold: true, color: C_ALERT, fontSize: 13, breakLine: false } },
        { text: "LLMs frequently overlook critical factual constraints buried in deep context spans.", options: { color: C_TEXT_DARK, fontSize: 12 } }
    ], { x: 6.8, y: 2.0, w: 2.4, h: 3.0, margin: 0, valign: "top" });

    slide.addNotes("To understand the core problem: modern multi-turn agents and tool executions generate massive prompt contexts over 75,000 tokens. This triggers quadratic self-attention costs, exhausts GPU KV caches, multiplies API billing, and causes factual degradation.");
}

// =========================================================================
// SLIDE 3: Mid-Term Recap (1/2) — Architectural Foundations & Distillation
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Mid-Term Recap: Initial Architecture & Distillation",
        "Foundational milestones established prior to the mid-term evaluation."
    );

    // 3 Sequential Foundation Cards
    const cards = [
        {
            title: "1. Dataset Synthesis Pipeline",
            subtitle: "Distillation via Teacher LLM",
            badge: "DATASET PREPARATION",
            points: [
                "Sourced 79,806 raw user prompts from HuggingFace (agentlans/prompt-quality).",
                "Employed LLaMA-3-8B-Instruct teacher model to distill 66,468 high-quality rewrite pairs.",
                "Curated a dedicated 13,338-sample held-out test split (test.jsonl) for empirical evaluation."
            ]
        },
        {
            title: "2. PEFT Exploration with LoRA",
            subtitle: "Parameter-Efficient Prototyping",
            badge: "MODEL ADAPTATION",
            points: [
                "Implemented Low-Rank Adaptation (LoRA, r=8, alpha=32) on t5-small base model (60.5M).",
                "Updated only 294,912 adapter parameters (0.48% of total model capacity).",
                "Validated that consumer GPUs could converge on prompt rewriting without modifying base weights."
            ]
        },
        {
            title: "3. API Gateway Prototype",
            subtitle: "Asynchronous Middleware Proxy",
            badge: "SYSTEM ARCHITECTURE",
            points: [
                "Constructed FastAPI asynchronous service with /optimize and /chat endpoints.",
                "Integrated upstream proxy with Google Gemini 2.5 Flash as the frontier downstream model.",
                "Established contract schemas, latency interceptors, and fallback handling mechanisms."
            ]
        }
    ];

    cards.forEach((c, idx) => {
        let x = 0.6 + idx * 2.95;
        slide.addShape(pres.ShapeType.roundRect, {
            x: x, y: 1.35, w: 2.8, h: 3.8,
            fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 1.2 }, rectRadius: 0.12
        });

        slide.addShape(pres.ShapeType.roundRect, {
            x: x + 0.2, y: 1.55, w: 2.4, h: 0.3,
            fill: { color: "E0F2FE" }, line: { color: C_PRIMARY, width: 0.8 }, rectRadius: 0.06
        });
        slide.addText(c.badge, {
            x: x + 0.2, y: 1.55, w: 2.4, h: 0.3,
            fontSize: 10, bold: true, color: C_PRIMARY, fontFace: "Calibri", align: "center", valign: "middle", margin: 0
        });

        slide.addText(c.title, {
            x: x + 0.2, y: 1.95, w: 2.4, h: 0.5,
            fontSize: 15, bold: true, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0
        });

        let bulletRuns = [];
        c.points.forEach((p, pIdx) => {
            bulletRuns.push({
                text: p + (pIdx < c.points.length - 1 ? "\n\n" : ""),
                options: { bullet: true, color: C_TEXT_DARK, fontSize: 11, fontFace: "Calibri" }
            });
        });
        slide.addText(bulletRuns, { x: x + 0.2, y: 2.55, w: 2.4, h: 2.4, margin: 0, valign: "top" });
    });

    slide.addNotes("As a recap of our mid-term progress: we established a dataset pipeline distilling 66,468 prompt pairs using LLaMA-3-8B, explored parameter-efficient fine-tuning with LoRA on T5-Small, and engineered an initial FastAPI gateway proxying to Gemini.");
}

// =========================================================================
// SLIDE 4: Mid-Term Recap (2/2) — Optimizer Discovery & Baseline Benchmarks
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Mid-Term Recap: Adafactor Discovery & Baseline Results",
        "Full fine-tuning experiments revealed the crucial role of sublinear second-moment factorization."
    );

    // Left: AdamW Memory Wall
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 4.25, h: 2.5,
        fill: { color: C_ALERT_LIGHT }, line: { color: C_ALERT_BORDER, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("AdamW: Second-Moment Memory Wall", {
        x: 0.85, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_ALERT, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Full Matrix Overhead O(RC):\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Stores 2 FP32 states (momentum and variance) for every parameter.\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "State Footprint: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "484 MB optimizer memory for a 60.5M model.\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Training Convergence: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Loss stalled at 1.079; high VRAM usage limited batch sizing.", options: { color: C_TEXT_DARK, fontSize: 12 } }
    ], { x: 0.85, y: 1.95, w: 3.75, h: 1.7, margin: 0, valign: "top" });

    // Right: Adafactor Factorization Solution
    slide.addShape(pres.ShapeType.roundRect, {
        x: 5.15, y: 1.35, w: 4.25, h: 2.5,
        fill: { color: "F0FDF4" }, line: { color: C_ACCENT, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("Adafactor: Sublinear Factorization", {
        x: 5.4, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Rank-1 Factorization O(R+C):\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Decomposes variance into row and column sums: V ≈ r · cᵀ / (1ᵀ r).\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "State Footprint: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "835 KB state memory (580x reduction!).\n", options: { bold: true, color: C_SECONDARY, fontSize: 12 } },
        { text: "Training Convergence: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Lower loss of 0.763, 52.49% token reduction at 19.75 ms latency.", options: { color: C_TEXT_DARK, fontSize: 12 } }
    ], { x: 5.4, y: 1.95, w: 3.75, h: 1.7, margin: 0, valign: "top" });

    // Bottom Box: Mid-Term Limitations (Setting up the post-midterm problem)
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 4.05, w: 8.8, h: 1.15,
        fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 1.2 }, rectRadius: 0.1
    });
    slide.addText("STATUS & CRITICAL LIMITATIONS AT MID-TERM:", {
        x: 0.85, y: 4.15, w: 8.3, h: 0.25,
        fontSize: 12, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText("While Adafactor solved memory bottlenecks for single-sentence prompts, our mid-term solution had fatal real-world limitations: it handled only isolated text queries, lacked structured data support, suffered from severe sequence truncation on JSON payloads, and relied on a single unverified cloud endpoint.", {
        x: 0.85, y: 4.45, w: 8.3, h: 0.65,
        fontSize: 11.5, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0
    });

    slide.addNotes("In the second mid-term slide, we highlight our Adafactor discovery, which provided a 580x state memory reduction over AdamW. However, we also identified critical limitations: the mid-term system completely failed when faced with structured data payloads.");
}

// =========================================================================
// SLIDE 5: Post-Midterm Discovery: The Receptive Field Bottleneck
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Post-Midterm Pivot: The Receptive Field Bottleneck",
        "Testing on real-world multi-agent prompts revealed why single-stage SLMs fail on enterprise workloads."
    );

    // Left Container: The Failure Mode
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_ALERT, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("The Failure Mode: Enterprise JSON Payloads", {
        x: 0.85, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_ALERT, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "The O(256) Token Boundary:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Small Seq2Seq models (T5/Flan-T5) have fixed positional encoding windows optimized for ~256 tokens.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Syntax Explosion:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Real prompts contain JSON arrays, SQL schemas, and telemetry logs that span 500-1500+ tokens.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Catastrophic Truncation:\n", options: { bold: true, color: C_ALERT, fontSize: 12 } },
        { text: "Feeding JSON into the SLM truncated essential data keys, hallucinated syntax, and corrupted downstream LLM outputs.", options: { color: C_TEXT_DARK, fontSize: 11.5 } }
    ], { x: 0.85, y: 1.95, w: 3.75, h: 3.0, margin: 0, valign: "top" });

    // Right Container: The Paradigm Shift
    slide.addShape(pres.ShapeType.roundRect, {
        x: 5.15, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("The Architectural Paradigm Shift", {
        x: 5.4, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Decoupling Semantics from Structure:\n", options: { bold: true, color: C_PRIMARY, fontSize: 12 } },
        { text: "Natural language instructions require probabilistic semantic abstraction. Structured data requires deterministic syntactic compression.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Stage 1 (Deterministic TOON):\n", options: { bold: true, color: C_SECONDARY, fontSize: 12 } },
        { text: "Eliminate JSON overhead losslessly before reaching the neural network.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Stage 2 (Specialized SLM):\n", options: { bold: true, color: C_PRIMARY, fontSize: 12 } },
        { text: "Feed only the natural query into the SLM, operating safely within its 256-token receptive field.", options: { color: C_TEXT_DARK, fontSize: 11.5 } }
    ], { x: 5.4, y: 1.95, w: 3.75, h: 3.0, margin: 0, valign: "top" });

    slide.addNotes("This slide marks our major pivot right after mid-term. Real-world prompts contain structured JSON. When we fed 600-token JSON into T5-Small, it truncated past 256 tokens, corrupting data. We realized natural instructions need semantic rewriting, while data needs deterministic compression.");
}

// =========================================================================
// SLIDE 6: Post-Midterm Innovation 1: TOON Engine (Stage 1)
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Post-Midterm Innovation: Stage 1 — TOON Engine",
        "Token-Oriented Object Notation eliminates JSON syntactic bloat while preserving 100% schema fidelity."
    );

    // Left Callout: Aggregate Metric
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 2.7, h: 3.8,
        fill: { color: C_SECONDARY }, rectRadius: 0.15
    });
    slide.addText("52.28%", {
        x: 0.6, y: 1.7, w: 2.7, h: 0.8,
        fontSize: 44, color: C_WHITE, bold: true, align: "center", fontFace: "Calibri", margin: 0
    });
    slide.addText("Aggregate Token Savings", {
        x: 0.6, y: 2.55, w: 2.7, h: 0.35,
        fontSize: 15, color: C_WHITE, bold: true, align: "center", fontFace: "Calibri", margin: 0
    });
    slide.addText("Evaluated across 5 enterprise schema categories:\n\n1,161 Tokens (JSON)\n↓\n554 Tokens (TOON)\n\nZero Information Loss", {
        x: 0.8, y: 3.0, w: 2.3, h: 1.9,
        fontSize: 12, color: "E2E8F0", align: "center", fontFace: "Calibri", margin: 0
    });

    // Right Column: 3 TOON Grammar Rules
    const toonRules = [
        {
            title: "1. Tabular Record Serialization (56% – 60% Savings)",
            desc: "Uniform object arrays declare keys once via header: key[N]{col1,col2}: followed by comma-separated values, eliminating repetitive key strings across rows."
        },
        {
            title: "2. Primitive Lists & Delimiter Pruning (30% – 36% Savings)",
            desc: "Serializes arrays inline (tags[3]: v1,v2,v3) and strips redundant quotes, curly braces, and syntactic colons that waste LLM tokens."
        },
        {
            title: "3. Receptive Field Shielding for SLMs",
            desc: "Compresses large structured payloads before inference, keeping instructional prompts strictly within the SLM's 256-token receptive field."
        }
    ];

    toonRules.forEach((r, idx) => {
        let y = 1.35 + idx * 1.30;
        slide.addShape(pres.ShapeType.roundRect, {
            x: 3.5, y: y, w: 5.9, h: 1.15,
            fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1.2 }, rectRadius: 0.1
        });
        slide.addText(r.title, {
            x: 3.75, y: y + 0.12, w: 5.4, h: 0.28,
            fontSize: 14, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
        });
        slide.addText(r.desc, {
            x: 3.75, y: y + 0.44, w: 5.4, h: 0.62,
            fontSize: 11.5, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0, valign: "top"
        });
    });

    slide.addNotes("To solve the structured data crisis, we engineered TOON (Token-Oriented Object Notation). By declaring schema keys once and formatting rows as CSV-like tuples, TOON cuts JSON token overhead by 52.28% losslessly across server telemetry, order catalogs, and cloud ACLs.");
}

// =========================================================================
// SLIDE 7: Post-Midterm Innovation 2: Scaling to Flan-T5-Base (Stage 2)
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Post-Midterm Innovation: Stage 2 — Scaling to Flan-T5-Base",
        "Scaled model capacity 4.09x on native CUDA to overcome T5-Small's conversational degradation."
    );

    // Left Container: T5-Small Baseline
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("T5-Small (Mid-Term Baseline)", {
        x: 0.85, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Parameter Count: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "60.5 Million parameters.\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Training Convergence: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Loss stalled at 0.763.\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Inference Latency: ", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Ultra-fast ~13.4 ms on RTX 4070.\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Qualitative Limitations: ", options: { bold: true, color: C_ALERT, fontSize: 12 } },
        { text: "Prone to repetitive loops, struggled with multi-clause negative constraints, occasionally stripped essential domain jargon.", options: { color: C_TEXT_DARK, fontSize: 11.5 } }
    ], { x: 0.85, y: 2.0, w: 3.75, h: 2.9, margin: 0, valign: "top" });

    // Right Container: Flan-T5-Base Scaling
    slide.addShape(pres.ShapeType.roundRect, {
        x: 5.15, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 2 }, rectRadius: 0.12
    });
    slide.addText("Flan-T5-Base (End-Term Production)", {
        x: 5.4, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Parameter Scaling: ", options: { bold: true, color: C_PRIMARY, fontSize: 12 } },
        { text: "247.6 Million parameters (4.09x scale increase).\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Hardware Training: ", options: { bold: true, color: C_PRIMARY, fontSize: 12 } },
        { text: "Fine-tuned natively on an NVIDIA RTX 4070 (BF16, 3 epochs on 66,468 pairs).\n\n", options: { color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Superior Convergence: ", options: { bold: true, color: C_PRIMARY, fontSize: 12 } },
        { text: "Reached outstanding training loss of 0.3444.\n\n", options: { color: C_SECONDARY, bold: true, fontSize: 12 } },
        { text: "Instruction Generalization: ", options: { bold: true, color: C_PRIMARY, fontSize: 12 } },
        { text: "Flan-tuning priors preserved complex instruction syntax, eliminated repetition, and achieved robust semantic fidelity.", options: { color: C_TEXT_DARK, fontSize: 11.5 } }
    ], { x: 5.4, y: 2.0, w: 3.75, h: 2.9, margin: 0, valign: "top" });

    slide.addNotes("For Stage 2, we scaled our SLM by over 4x to Flan-T5-Base with 247.6M parameters. Trained on native CUDA RTX 4070 tensor cores, loss dropped to 0.344. Flan-T5 dramatically elevated reasoning quality, eliminating conversational repetition while strictly preserving instructions.");
}

// =========================================================================
// SLIDE 8: Empirical Benchmark: 4 Production SLMs (13,338 Samples)
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Empirical Benchmark: 4 Production SLMs (13,338 Samples)",
        "Comprehensive evaluation on NVIDIA RTX 4070 across the complete held-out test split (test.jsonl)."
    );

    // Summary banner
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.25, w: 8.8, h: 0.5,
        fill: { color: "F1F5F9" }, line: { color: C_CARD_BORDER, width: 1 }, rectRadius: 0.08
    });
    slide.addText("Total Test Split: 13,338 Held-Out Samples | Benchmark Duration: 31.6 mins | GPU Throughput: 28.1 Inferences/Sec", {
        x: 0.8, y: 1.25, w: 8.4, h: 0.5,
        fontSize: 12, bold: true, color: C_PRIMARY, fontFace: "Calibri", align: "center", valign: "middle", margin: 0
    });

    // 4 Model Comparison Table
    const tableData = [
        [
            { text: "Evaluation Metric", options: { bold: true, fill: { color: "0F2942" }, color: C_WHITE, fontSize: 11 } },
            { text: "Flan-T5 (Adafactor)", options: { bold: true, fill: { color: C_PRIMARY }, color: C_WHITE, fontSize: 11 } },
            { text: "Flan-T5 (AdamW)", options: { bold: true, fill: { color: "028090" }, color: C_WHITE, fontSize: 11 } },
            { text: "T5-Small (Adafactor)", options: { bold: true, fill: { color: "334155" }, color: C_WHITE, fontSize: 11 } },
            { text: "T5-Small (AdamW)", options: { bold: true, fill: { color: "475569" }, color: C_WHITE, fontSize: 11 } }
        ],
        [
            { text: "Model Architecture", options: { bold: true } },
            { text: "Seq2Seq (Flan-T5)" }, { text: "Seq2Seq (Flan-T5)" }, { text: "Seq2Seq (T5)" }, { text: "Seq2Seq (T5)" }
        ],
        [
            { text: "Parameter Count", options: { bold: true } },
            { text: "247.6M (~248M)" }, { text: "247.6M (~248M)" }, { text: "60.5M" }, { text: "60.5M" }
        ],
        [
            { text: "Optimizer & Learning Rate", options: { bold: true } },
            { text: "Adafactor (lr=1e-3)" }, { text: "AdamW (lr=5e-5)" }, { text: "Adafactor (lr=1e-3)" }, { text: "AdamW (lr=5e-5)" }
        ],
        [
            { text: "Aggregate Token Reduction", options: { bold: true } },
            { text: "71.53%", options: { bold: true, color: C_SECONDARY } },
            { text: "43.34%" },
            { text: "37.95%" },
            { text: "37.13%" }
        ],
        [
            { text: "Mean Inference Latency", options: { bold: true } },
            { text: "57.73 ms" }, { text: "55.26 ms" }, { text: "13.39 ms" }, { text: "14.45 ms" }
        ],
        [
            { text: "Tournament Win Count", options: { bold: true } },
            { text: "11,246 (84.3%)", options: { bold: true, color: C_PRIMARY } },
            { text: "1,408 (10.6%)" },
            { text: "330 (2.5%)" },
            { text: "354 (2.7%)" }
        ]
    ];

    slide.addTable(tableData, {
        x: 0.6, y: 1.95, w: 8.8, h: 2.8,
        colW: [2.4, 1.6, 1.6, 1.6, 1.6],
        border: { pt: 0.5, color: "CBD5E1" },
        align: "center",
        valign: "middle",
        fontSize: 10.5,
        fontFace: "Calibri"
    });

    // Key insight footer note
    slide.addText("Empirical Finding: Adafactor's second-moment factorization acts as an implicit regularizer, yielding superior compression across both architectures (71.53% on Flan-T5) while dominating tournament selection with an 84.3% overall win rate.", {
        x: 0.6, y: 4.85, w: 8.8, h: 0.45,
        fontSize: 10.5, color: C_TEXT_MUTED, italic: true, align: "center", fontFace: "Calibri", margin: 0
    });

    slide.addNotes("This table represents our massive GPU benchmark over 13,338 held-out test prompts. Flan-T5-Base with Adafactor dominated with 71.53% token reduction and 11,246 tournament wins (84.3%), running at 57.7 milliseconds on consumer hardware.");
}

// =========================================================================
// SLIDE 9: Multi-SLM Tournament Arena & Qualitative Analysis
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Multi-SLM Tournament Arena: Qualitative Analysis",
        "Head-to-head empirical comparisons demonstrate superior compression density and fidelity."
    );

    const cases = [
        {
            title: "Case 1: Legal & Contractual Clause Preservation",
            raw: "Context: 'this Agreement. Dutch Subsidiary shall mean any Subsidiary incorporated under the laws of The Netherlands. ECF Required Percentage...' (151 tokens)",
            flanAda: "Distilled: Exact operational definition extracted into 11 tokens (95.7% reduction) while preserving full legal precision.",
            smallT5: "T5-Small: Truncated to 46 tokens but dropped specific percentage calculation requirements."
        },
        {
            title: "Case 2: Code Array Validation & Regex Logic",
            raw: "Prompt: '!Given an array of string, that each string is supposed to be an email, how do I make sure each item in this array in a valid email...' (81 tokens)",
            flanAda: "Distilled: Synthesized clean directive prompt into 52 tokens (46.4% reduction), preserving boolean filtering rules.",
            smallT5: "T5-Small: Produced 79 tokens (only 10.2% reduction) repeating phrasing."
        },
        {
            title: "Case 3: Stylistic Pruning & Grammar Normalization",
            raw: "Prompt: 'Explain what amortization is in reference to mutual fund accounting on fixed income securities...' (44 tokens)",
            flanAda: "Distilled: High-density prompt of 25 tokens (43.2% reduction), eliminating rambling conversational filler words.",
            smallT5: "T5-Small: Over-expanded prompt to 51 tokens (-155% reduction, negative compression)."
        }
    ];

    cases.forEach((c, idx) => {
        let y = 1.35 + idx * 1.30;
        slide.addShape(pres.ShapeType.roundRect, {
            x: 0.6, y: y, w: 8.8, h: 1.18,
            fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1.2 }, rectRadius: 0.1
        });
        slide.addText(c.title, {
            x: 0.85, y: y + 0.1, w: 8.3, h: 0.25,
            fontSize: 13.5, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
        });
        slide.addText([
            { text: "RAW: ", options: { bold: true, color: C_TEXT_MUTED, fontSize: 10.5 } },
            { text: c.raw + "\n", options: { color: C_TEXT_DARK, fontSize: 10.5 } },
            { text: "FLAN-T5 (ADAFACTOR): ", options: { bold: true, color: C_SECONDARY, fontSize: 10.5 } },
            { text: c.flanAda + "\n", options: { color: C_TEXT_DARK, fontSize: 10.5 } },
            { text: "T5-SMALL BASELINE: ", options: { bold: true, color: C_ALERT, fontSize: 10.5 } },
            { text: c.smallT5, options: { color: C_TEXT_DARK, fontSize: 10.5 } }
        ], { x: 0.85, y: y + 0.35, w: 8.3, h: 0.75, margin: 0, valign: "top" });
    });

    slide.addNotes("Looking at qualitative cases from our tournament arena: in legal contexts, Flan-T5 extracts core definitions into 11 tokens without losing meaning, whereas T5-Small repeats phrases and sometimes over-expands conversational filler.");
}

// =========================================================================
// SLIDE 10: Heterogeneous Multi-Provider Downstream Dispatcher
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Post-Midterm Milestone: Multi-Provider LLM Dispatcher",
        "Engineered a modular, vendor-agnostic proxy gateway supporting Edge, On-Premises, and Cloud tiers."
    );

    const tiers = [
        {
            name: "Tier 1: Local Edge Inference",
            tech: "Ollama HTTP Engine",
            model: "LLaMA-3-8B-Instruct",
            desc: "Zero-cost, completely air-gapped on-device deployment for confidential enterprise and edge environments.",
            features: "• Local REST API\n• Zero cloud token billing\n• 100% data privacy"
        },
        {
            name: "Tier 2: On-Prem Structured Reasoning",
            tech: "LM Studio Runtime",
            model: "DeepSeek-R1-Distill-Llama-8B",
            desc: "Locally-hosted chain-of-thought reasoning models utilizing OpenAI-compatible chat endpoints.",
            features: "• OpenAI contract compliance\n• Deep analytical reasoning\n• Transparent CoT traces"
        },
        {
            name: "Tier 3: Frontier Managed Cloud",
            tech: "Google GenAI SDK",
            model: "Google Gemini 2.5 Flash",
            desc: "Hyperscale managed API for enterprise-grade throughput, massive concurrency, and multimodal processing.",
            features: "• Sub-second TTFT\n• Hyperscale elasticity\n• Pay-per-token optimization"
        }
    ];

    tiers.forEach((t, idx) => {
        let x = 0.6 + idx * 2.95;
        slide.addShape(pres.ShapeType.roundRect, {
            x: x, y: 1.35, w: 2.8, h: 3.8,
            fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 1.5 }, rectRadius: 0.12
        });

        slide.addShape(pres.ShapeType.roundRect, {
            x: x + 0.2, y: 1.55, w: 2.4, h: 0.35,
            fill: { color: C_PRIMARY }, rectRadius: 0.08
        });
        slide.addText(t.name, {
            x: x + 0.2, y: 1.55, w: 2.4, h: 0.35,
            fontSize: 11, bold: true, color: C_WHITE, fontFace: "Calibri", align: "center", valign: "middle", margin: 0
        });

        slide.addText(t.tech, {
            x: x + 0.2, y: 2.0, w: 2.4, h: 0.28,
            fontSize: 12, bold: true, color: C_SECONDARY, fontFace: "Calibri", align: "center", margin: 0
        });
        slide.addText(t.model, {
            x: x + 0.2, y: 2.28, w: 2.4, h: 0.25,
            fontSize: 11, italic: true, color: C_TEXT_MUTED, fontFace: "Calibri", align: "center", margin: 0
        });

        slide.addText(t.desc, {
            x: x + 0.2, y: 2.65, w: 2.4, h: 1.0,
            fontSize: 11, color: C_TEXT_DARK, fontFace: "Calibri", align: "center", margin: 0
        });

        slide.addShape(pres.ShapeType.rect, {
            x: x + 0.2, y: 3.75, w: 2.4, h: 1.25,
            fill: { color: "F1F5F9" }, line: { color: C_CARD_BORDER, width: 0.8 }
        });
        slide.addText(t.features, {
            x: x + 0.3, y: 3.85, w: 2.2, h: 1.05,
            fontSize: 11, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0, valign: "top"
        });
    });

    slide.addNotes("At mid-term, we only had a mock script talking to Gemini. Post-midterm, we built a heterogeneous multi-provider dispatcher supporting 3 operational tiers: local edge inference via Ollama, on-prem structured reasoning via LM Studio, and cloud API scale via Gemini.");
}

// =========================================================================
// SLIDE 11: Real-Time Dual-Pathway Amortization & Net Negative Latency
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Groundbreaking Finding: Net Negative Latency (Δτ > 0)",
        "Downstream autoregressive generation savings surpass upstream middleware processing overhead."
    );

    // Theory & Formulation Container
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 8.8, h: 1.05,
        fill: { color: "F8FAFC" }, line: { color: C_PRIMARY, width: 1.2 }, rectRadius: 0.1
    });
    slide.addText("Dual-Pathway Real-Time A/B Latency Formulation:", {
        x: 0.85, y: 1.45, w: 8.3, h: 0.25,
        fontSize: 12, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText("Token Delta: ΔN = N_direct - N_opt    |    Net Turnaround Delta: Δτ = τ_direct - (τ_middleware + τ_LLM_opt)\nWhen Δτ > 0, the middleware achieves Net Negative Latency: the compressed prompt accelerates the overall user response time!", {
        x: 0.85, y: 1.75, w: 8.3, h: 0.55,
        fontSize: 11.5, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0
    });

    // 3 Empirical Provider Results
    const results = [
        {
            provider: "Local Ollama (LLaMA-3-8B)",
            tokenRed: "52.74%",
            netSaved: "+201.5 ms",
            sub: "Local KV cache speedup"
        },
        {
            provider: "LM Studio (DeepSeek-R1)",
            tokenRed: "52.94%",
            netSaved: "+246.3 ms",
            sub: "Reasoning trace speedup"
        },
        {
            provider: "Cloud Gemini 2.5 Flash",
            tokenRed: "52.92%",
            netSaved: "+137.8 ms",
            sub: "Cloud TTFT acceleration"
        }
    ];

    results.forEach((r, idx) => {
        let x = 0.6 + idx * 2.95;
        slide.addShape(pres.ShapeType.roundRect, {
            x: x, y: 2.6, w: 2.8, h: 2.55,
            fill: { color: C_CARD_BG }, line: { color: C_ACCENT, width: 1.5 }, rectRadius: 0.12
        });

        slide.addText(r.provider, {
            x: x + 0.15, y: 2.75, w: 2.5, h: 0.4,
            fontSize: 13, bold: true, color: C_PRIMARY, fontFace: "Calibri", align: "center", margin: 0
        });

        slide.addText(r.netSaved, {
            x: x + 0.15, y: 3.25, w: 2.5, h: 0.6,
            fontSize: 32, bold: true, color: C_SECONDARY, fontFace: "Calibri", align: "center", margin: 0
        });
        slide.addText("Net Turnaround Time Saved", {
            x: x + 0.15, y: 3.9, w: 2.5, h: 0.25,
            fontSize: 11, bold: true, color: C_TEXT_DARK, fontFace: "Calibri", align: "center", margin: 0
        });

        slide.addText(`Token Reduction: ${r.tokenRed}\n(${r.sub})`, {
            x: x + 0.15, y: 4.25, w: 2.5, h: 0.75,
            fontSize: 11, color: C_TEXT_MUTED, fontFace: "Calibri", align: "center", margin: 0
        });
    });

    slide.addNotes("This is one of the most exciting empirical breakthroughs of our project: Net Negative Latency. Because generating tokens autoregressively is slow, reducing input tokens by 52% saves more time on the downstream model than our SLM takes to compress it. Our middleware is actually a latency accelerator!");
}

// =========================================================================
// SLIDE 12: Production Engineering & Interactive Dashboard
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Production Engineering & Observability Suite",
        "Production FastAPI gateway paired with an interactive real-time dashboard and test rigor."
    );

    // Left Container: FastAPI Core
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("FastAPI Middleware Core (main.py)", {
        x: 0.85, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "Modular REST Endpoints:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "• POST /optimize: Returns preview and token reduction metrics.\n• POST /chat: Live dual-stage dispatch to selected LLM provider.\n• POST /api/arena: Multi-SLM tournament comparison.\n• GET /api/benchmarks: Historical batch evaluation statistics.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Thread-Safe Observability:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Persistent logging in eval_store.py capturing latency deltas and token economy for audit trails.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "40/40 Passing Unit & Integration Tests:\n", options: { bold: true, color: C_SECONDARY, fontSize: 12 } },
        { text: "Executed pytest suite across TOON serialization, SLM prefixes, and gateway proxies with 100% success in 5.28s.", options: { color: C_TEXT_DARK, fontSize: 11.5 } }
    ], { x: 0.85, y: 2.0, w: 3.75, h: 2.9, margin: 0, valign: "top" });

    // Right Container: Dashboard Suite
    slide.addShape(pres.ShapeType.roundRect, {
        x: 5.15, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_SECONDARY, width: 1.5 }, rectRadius: 0.12
    });
    slide.addText("Interactive Web Dashboard (static/)", {
        x: 5.4, y: 1.55, w: 3.75, h: 0.35,
        fontSize: 16, bold: true, color: C_SECONDARY, fontFace: "Calibri", margin: 0
    });
    slide.addText([
        { text: "One-Click Operational Scripts:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Automated environment initialization via run_dashboard.bat and run_dashboard.ps1.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Real-Time Dual-Pathway Comparison:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Interactive split-screen interface displaying original vs. compressed prompt, live token counters, and token reduction percentage.\n\n", options: { color: C_TEXT_DARK, fontSize: 11.5 } },
        { text: "Multi-SLM Tournament Selector:\n", options: { bold: true, color: C_TEXT_DARK, fontSize: 12 } },
        { text: "Allows engineers to switch seamlessly between Flan-T5 and T5-Small models to evaluate rewrites on custom prompts.", options: { color: C_TEXT_DARK, fontSize: 11.5 } }
    ], { x: 5.4, y: 2.0, w: 3.75, h: 2.9, margin: 0, valign: "top" });

    slide.addNotes("Beyond models and math, we engineered a production-grade software system: a FastAPI service with 40/40 passing unit and integration tests, an evaluation store, and an interactive web dashboard for real-time demonstration and observability.");
}

// =========================================================================
// SLIDE 13: Academic Research Paper & Publication Lifecycle
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Academic Research Asset: 10-Page Research Paper",
        "Complete academic publication lifecycle documenting formal theory, taxonomy, and empirical validation."
    );

    // Header banner with Paper Details
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 8.8, h: 1.25,
        fill: { color: "F8FAFC" }, line: { color: C_PRIMARY, width: 1.5 }, rectRadius: 0.1
    });
    slide.addText("Dual-Stage Prompt Optimization and Compression for Large Language Models:\nCombining Token-Oriented Object Notation with Fine-Tuned Small Language Models", {
        x: 0.85, y: 1.45, w: 8.3, h: 0.55,
        fontSize: 14, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
    });
    slide.addText("Author: Shubham Jain | Affiliation: JK Lakshmipat University, Jaipur, India\nCompiled PDF: review_paper/main.pdf (10 Pages, 299 KB) | Consolidated Bibliography: 22 Citations", {
        x: 0.85, y: 2.05, w: 8.3, h: 0.45,
        fontSize: 11.5, color: C_TEXT_MUTED, fontFace: "Calibri", margin: 0
    });

    // 3 Version Evolution Cards
    const versions = [
        {
            ver: "Version 1.0 (Oct 9 - Mid-Term)",
            pages: "6 Pages (227 KB)",
            contrib: "• 4-category taxonomy (2020-2025)\n• T5-Small middleware proxy\n• Adafactor 580x memory proofs\n• Single downstream Gemini cloud"
        },
        {
            ver: "Version 2.0 (Oct 17 - Scaling)",
            pages: "8 Pages (286 KB)",
            contrib: "• Formal TOON grammar rules\n• 52.28% JSON compression results\n• Flan-T5 CUDA scaling on RTX 4070\n• Receptive field decoupling theory"
        },
        {
            ver: "Version 3.0 (Oct 23 - Current)",
            pages: "10 Pages (299 KB)",
            contrib: "• Multi-provider dispatcher model\n• Dual-pathway A/B math (ΔN, Δτ)\n• Net negative latency proofs\n• 13,338-sample 4-SLM benchmark"
        }
    ];

    versions.forEach((v, idx) => {
        let x = 0.6 + idx * 2.95;
        slide.addShape(pres.ShapeType.roundRect, {
            x: x, y: 2.75, w: 2.8, h: 2.4,
            fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1.2 }, rectRadius: 0.1
        });
        slide.addText(v.ver, {
            x: x + 0.15, y: 2.9, w: 2.5, h: 0.3,
            fontSize: 12.5, bold: true, color: C_PRIMARY, fontFace: "Calibri", align: "center", margin: 0
        });
        slide.addText(v.pages, {
            x: x + 0.15, y: 3.2, w: 2.5, h: 0.25,
            fontSize: 11, italic: true, color: C_SECONDARY, fontFace: "Calibri", align: "center", margin: 0
        });
        slide.addText(v.contrib, {
            x: x + 0.2, y: 3.5, w: 2.4, h: 1.5,
            fontSize: 10.5, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0, valign: "top"
        });
    });

    slide.addNotes("A major outcome of this capstone is a comprehensive 10-page scientific research paper authored by me. We maintained strict versioning in review_paper/ tracking the journey from v1 at midterm to v3 with our full empirical benchmark and dual-pathway theorems.");
}

// =========================================================================
// SLIDE 14: Project Impact: Mid-Term vs. End-Term Comparative Matrix
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Project Impact: Mid-Term vs. End-Term Comparative Matrix",
        "A holistic contrast demonstrating the scale of engineering and scientific advancement achieved."
    );

    const compTable = [
        [
            { text: "Architectural Dimension", options: { bold: true, fill: { color: "0F2942" }, color: C_WHITE, fontSize: 11 } },
            { text: "Mid-Term Milestone (Oct 8)", options: { bold: true, fill: { color: "475569" }, color: C_WHITE, fontSize: 11 } },
            { text: "End-Term Accomplishment (Oct 29)", options: { bold: true, fill: { color: C_PRIMARY }, color: C_WHITE, fontSize: 11 } }
        ],
        [
            { text: "Model Architecture", options: { bold: true } },
            { text: "T5-Small (60.5M params), prone to phrase repetition" },
            { text: "Flan-T5-Base (247.6M params, 4.09x scale) with instruction priors" }
        ],
        [
            { text: "Structured Context Handling", options: { bold: true } },
            { text: "None; JSON caused 256-token sequence truncation" },
            { text: "Stage 1 TOON Engine (52.28% lossless compression)" }
        ],
        [
            { text: "Empirical Benchmark Scope", options: { bold: true } },
            { text: "~100 preliminary test prompts on single model" },
            { text: "13,338 held-out test prompts across 4 production SLMs" }
        ],
        [
            { text: "Downstream LLM Dispatch", options: { bold: true } },
            { text: "Google Gemini 2.5 Flash only" },
            { text: "3-Tier: Local Ollama (Edge), LM Studio (On-Prem), Gemini (Cloud)" }
        ],
        [
            { text: "End-to-End Latency Impact", options: { bold: true } },
            { text: "Middleware treated as pure processing overhead" },
            { text: "Proved Net Negative Latency (Δτ > 0, saving 137ms – 246ms)" }
        ],
        [
            { text: "Academic & Software Assets", options: { bold: true } },
            { text: "Prototype scripts & preliminary slide deck" },
            { text: "10-Page Research Paper + Web Dashboard + 40/40 Passing Tests" }
        ]
    ];

    slide.addTable(compTable, {
        x: 0.6, y: 1.35, w: 8.8, h: 3.8,
        colW: [2.2, 3.3, 3.3],
        border: { pt: 0.5, color: "CBD5E1" },
        align: "left",
        valign: "middle",
        fontSize: 10.5,
        fontFace: "Calibri"
    });

    slide.addNotes("This comparative matrix provides a high-level summary of what was accomplished after the midterm. We scaled models by 4x, invented TOON for structured data, scaled benchmarks from 100 to 13,338 samples, supported 3 LLM providers, and proved net negative latency.");
}

// =========================================================================
// SLIDE 15: Future Scope & Long-Term Roadmap
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "Future Scope & Long-Term Roadmap",
        "Strategic research and engineering horizons for prompt optimization and middleware systems."
    );

    const roadmap = [
        {
            title: "1. On-Device Continuous Learning",
            desc: "Leverage Adafactor's 835 KB state footprint to perform continuous local adaptation on edge workstations without exhausting VRAM."
        },
        {
            title: "2. Specialized Domain LoRA Adapters",
            desc: "Train pluggable, dynamic low-rank adapters tailored for specialized verticals: legal jurisprudence, biomedical records, and enterprise code bases."
        },
        {
            title: "3. Model Context Protocol (MCP) Integration",
            desc: "Embed native support for the open Model Context Protocol to dynamically discover, filter, and compress agentic tool schemas in real time."
        },
        {
            title: "4. Multi-Modal TOON Serialization",
            desc: "Extend TOON syntax to compactly encode structured multi-modal metadata: image coordinate bounding boxes, audio event logs, and UI trees."
        }
    ];

    roadmap.forEach((r, idx) => {
        let x = 0.6 + (idx % 2) * 4.55;
        let y = 1.45 + Math.floor(idx / 2) * 1.85;

        slide.addShape(pres.ShapeType.roundRect, {
            x: x, y: y, w: 4.25, h: 1.65,
            fill: { color: C_CARD_BG }, line: { color: C_PRIMARY, width: 1.2 }, rectRadius: 0.12
        });
        slide.addText(r.title, {
            x: x + 0.25, y: y + 0.2, w: 3.75, h: 0.35,
            fontSize: 14.5, bold: true, color: C_PRIMARY, fontFace: "Calibri", margin: 0
        });
        slide.addText(r.desc, {
            x: x + 0.25, y: y + 0.6, w: 3.75, h: 0.95,
            fontSize: 11.5, color: C_TEXT_DARK, fontFace: "Calibri", margin: 0, valign: "top"
        });
    });

    slide.addNotes("For our long-term roadmap, we envision: on-device continuous training using Adafactor's sublinear memory, domain-specific LoRA adapters, native Model Context Protocol integration, and multi-modal extensions.");
}

// =========================================================================
// SLIDE 16: References & Academic Bibliography (As explicitly requested)
// =========================================================================
{
    let slide = createStandardSlide(pres,
        "References & Academic Bibliography",
        "Key foundational literature, empirical benchmarks, and publications informing this capstone."
    );

    const col1 = [
        "[1] Jiang, H., et al. (2023). 'LLMLingua: Compressing Prompts for Accelerated Inference.' In Proceedings of EMNLP 2023.",
        "[2] Shazeer, N., & Stern, M. (2018). 'Adafactor: Adaptive Learning Rates with Sublinear Memory Cost.' In Proceedings of ICML 2018.",
        "[3] Raffel, C., et al. (2020). 'Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer.' JMLR, 21(140).",
        "[4] Chung, H. W., et al. (2022). 'Scaling Instruction-Finetuned Language Models (Flan-T5).' arXiv preprint arXiv:2210.11416."
    ];

    const col2 = [
        "[5] Hu, E. J., et al. (2021). 'LoRA: Low-Rank Adaptation of Large Language Models.' In Proceedings of ICLR 2022.",
        "[6] Dubey, A., et al. (2024). 'The Llama 3 Herd of Models.' Meta AI Research Technical Report.",
        "[7] DeepSeek-AI (2025). 'DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning.' arXiv:2501.12948.",
        "[8] Jain, Shubham (2026). 'Dual-Stage Prompt Optimization and Compression for Large Language Models.' JK Lakshmipat University Research Archive."
    ];

    // Left references box
    slide.addShape(pres.ShapeType.roundRect, {
        x: 0.6, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1 }, rectRadius: 0.1
    });
    let runs1 = [];
    col1.forEach((ref, idx) => {
        runs1.push({
            text: ref + (idx < col1.length - 1 ? "\n\n" : ""),
            options: { color: C_TEXT_DARK, fontSize: 10.5, fontFace: "Calibri" }
        });
    });
    slide.addText(runs1, { x: 0.8, y: 1.55, w: 3.85, h: 3.4, margin: 0, valign: "top" });

    // Right references box
    slide.addShape(pres.ShapeType.roundRect, {
        x: 5.15, y: 1.35, w: 4.25, h: 3.8,
        fill: { color: C_CARD_BG }, line: { color: C_CARD_BORDER, width: 1 }, rectRadius: 0.1
    });
    let runs2 = [];
    col2.forEach((ref, idx) => {
        runs2.push({
            text: ref + (idx < col2.length - 1 ? "\n\n" : ""),
            options: { color: C_TEXT_DARK, fontSize: 10.5, fontFace: "Calibri" }
        });
    });
    slide.addText(runs2, { x: 5.35, y: 1.55, w: 3.85, h: 3.4, margin: 0, valign: "top" });

    slide.addNotes("Finally, here are the principal academic references underpinning this research, spanning extractive compression, sublinear optimizers, instruction-tuned SLMs, open-weights teacher distillation, and my own university research paper. Thank you, and I look forward to your questions.");
}

// =========================================================================
// Compile & Export Presentation
// =========================================================================
const outputPath = path.join(__dirname, "Prompt_Compression_Engine_EndTerm.pptx");
pres.writeFile({ fileName: outputPath }).then(() => {
    console.log("SUCCESS: End-term presentation generated successfully at:", outputPath);
}).catch(err => {
    console.error("ERROR generating presentation:", err);
    process.exit(1);
});
