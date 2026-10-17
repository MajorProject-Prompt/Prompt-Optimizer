const pptxgen = require('pptxgenjs');

let pres = new pptxgen();
pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 inches

// Palette (Midnight Executive)
const PRIMARY = "1E2761";
const SECONDARY = "CADCFC";
const BG = "FFFFFF";
const TEXT_DARK = "212121";

let slide = pres.addSlide();
slide.background = { color: BG };

// Title
slide.addText("System Architecture: t5-small", {
    x: 0.5, y: 0.4, w: 9.0, h: 0.6,
    fontSize: 36, bold: true, color: PRIMARY,
    fontFace: "Arial"
});

// Cell 1: High-Level Paradigm
slide.addText("Text-to-Text Transfer Transformer", {
    x: 0.5, y: 1.2, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Unifies NLP tasks into text-in, text-out operations.\n", options: { bullet: true, breakLine: true } },
        { text: "• Input: Bloated raw prompt + task instruction.\n", options: { bullet: true, breakLine: true } },
        { text: "• Output: Surgically compressed, high-entropy prompt.", options: { bullet: true } }
    ],
    { x: 0.5, y: 1.6, w: 4.3, h: 1.2, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

// Cell 2: Core Architectural Structure
slide.addText("Core Structure (Seq2Seq)", {
    x: 5.2, y: 1.2, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Bidirectional Encoder (6 Layers): Full global semantic understanding.\n", options: { bullet: true, breakLine: true } },
        { text: "• Autoregressive Decoder (6 Layers): Causal masking for generation.\n", options: { bullet: true, breakLine: true } },
        { text: "• Relative Position Embeddings: Adaptable to varying sequence lengths.", options: { bullet: true } }
    ],
    { x: 5.2, y: 1.6, w: 4.3, h: 1.2, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

// Cell 3: Technical Specifications
slide.addText("Technical Specifications", {
    x: 0.5, y: 3.1, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Parameters: ~60.5 Million\n", options: { bullet: true, breakLine: true } },
        { text: "• Encoder / Decoder Layers: 6 / 6\n", options: { bullet: true, breakLine: true } },
        { text: "• Hidden Dimension: 512\n", options: { bullet: true, breakLine: true } },
        { text: "• Feed-Forward Dimension: 2048\n", options: { bullet: true, breakLine: true } },
        { text: "• Attention Heads: 8", options: { bullet: true } }
    ],
    { x: 0.5, y: 3.5, w: 4.3, h: 1.5, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

// Cell 4: Integration
slide.addText("Pipeline Integration", {
    x: 5.2, y: 3.1, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Frozen Weights: Prevents forgetting grammar and reasoning.\n", options: { bullet: true, breakLine: true } },
        { text: "• LoRA Injection: Low-rank adapters cut trainable params by 98%.\n", options: { bullet: true, breakLine: true } },
        { text: "• Optimizers: AdamW or Adafactor applied to 66k dataset samples.\n", options: { bullet: true, breakLine: true } },
        { text: "• Accelerated Inference: Sub-20ms latency on GeForce RTX 4070 (batch_size=64).", options: { bullet: true } }
    ],
    { x: 5.2, y: 3.5, w: 4.3, h: 1.5, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

pres.writeFile({ fileName: "T5_Small_Architecture.pptx" }).then(() => {
    console.log("PPTX created");
}).catch(err => {
    console.error(err);
});
