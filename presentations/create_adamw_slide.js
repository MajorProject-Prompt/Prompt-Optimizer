const pptxgen = require('pptxgenjs');

let pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';

// Palette (Midnight Executive)
const PRIMARY = "1E2761";
const SECONDARY = "CADCFC";
const BG = "FFFFFF";
const TEXT_DARK = "212121";
const ACCENT = "D32F2F"; // Soft red for "Problem"

let slide = pres.addSlide();
slide.background = { color: BG };

// Title
slide.addText("The AdamW Optimizer", {
    x: 0.5, y: 0.4, w: 9.0, h: 0.6,
    fontSize: 36, bold: true, color: PRIMARY,
    fontFace: "Arial"
});

slide.addText("Adaptive Moment Estimation with Decoupled Weight Decay", {
    x: 0.5, y: 1.0, w: 9.0, h: 0.3,
    fontSize: 16, italic: true, color: "555555",
    fontFace: "Arial"
});

// Cell 1: The Problem
slide.addText("1. The Problem with Original Adam", {
    x: 0.5, y: 1.6, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: ACCENT, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Weight Decay is used to prevent overfitting by penalizing large weights.\n", options: { bullet: true, breakLine: true } },
        { text: "• Original Adam incorrectly combined weight decay inside the adaptive learning rate calculation.\n", options: { bullet: true, breakLine: true } },
        { text: "• Result: Suboptimal regularization that prevented the model from converging to the best solution.", options: { bullet: true } }
    ],
    { x: 0.5, y: 2.0, w: 4.3, h: 1.3, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

// Cell 2: The Innovation
slide.addText("2. The Innovation of AdamW", {
    x: 5.2, y: 1.6, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Proposed in 2017 to fix the weight decay flaw.\n", options: { bullet: true, breakLine: true } },
        { text: "• Mathematically decouples the weight decay step from the gradient update.\n", options: { bullet: true, breakLine: true } },
        { text: "• Mechanism: Applies weight decay penalty after adaptive learning rate and momentum are calculated.", options: { bullet: true } }
    ],
    { x: 5.2, y: 2.0, w: 4.3, h: 1.3, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

// Cell 3: Why Use It?
slide.addText("3. Why Use AdamW?", {
    x: 0.5, y: 3.6, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "• Better Generalization: Excels at unseen data.\n", options: { bullet: true, breakLine: true } },
        { text: "• Training Stability: Crucial for complex architectures.\n", options: { bullet: true, breakLine: true } },
        { text: "• The Gold Standard: Default choice in Hugging Face for T5, Llama, GPT, and BERT.", options: { bullet: true } }
    ],
    { x: 0.5, y: 4.0, w: 4.3, h: 1.1, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

// Cell 4: Summary for the Project
slide.addText("Project Application", {
    x: 5.2, y: 3.6, w: 4.3, h: 0.4,
    fontSize: 18, bold: true, color: PRIMARY, fontFace: "Arial"
});
slide.addText(
    [
        { text: "AdamW = Adam + Correctly Implemented Weight Decay", options: { bold: true, breakLine: true } },
        { text: "\n", options: { breakLine: true } },
        { text: "By ensuring stable, well-regularized training, AdamW prevents overfitting and acts as the foundation for fine-tuning our t5-small prompt optimization engine.", options: {} }
    ],
    { x: 5.2, y: 4.0, w: 4.3, h: 1.1, fontSize: 13, color: TEXT_DARK, align: "left", valign: "top", fontFace: "Arial", paraSpaceAfter: 6 }
);

pres.writeFile({ fileName: "AdamW_Optimizer.pptx" }).then(() => {
    console.log("PPTX created");
}).catch(err => {
    console.error(err);
});
