const bidi = require('bidi-js')();

const ISOLATE_MARKS = /[\u2066-\u2069]/;
const HEBREW = /[\u0590-\u05FF]/;
// Passing features makes pdfkit lay out a run as a whole instead of word by word.
const WHOLE_RUN = { features: [], lineBreak: false };

// Splits text into runs in the order they appear on the page, left to right.
// The font engine reverses Hebrew runs by itself, so those stay in reading order.
function visualRuns(text) {
  const levels = bidi.getEmbeddingLevels(text, 'rtl');
  const runs = [];
  for (const index of bidi.getReorderedIndices(text, levels)) {
    if (ISOLATE_MARKS.test(text[index])) continue;
    const isRtl = levels.levels[index] % 2 === 1;
    const char = (isRtl && bidi.getMirroredCharacter(text[index])) || text[index];
    const isHebrew = HEBREW.test(char);
    const last = runs[runs.length - 1];
    if (!last || last.isHebrew !== isHebrew) runs.push({ isHebrew, text: char });
    else last.text = isHebrew ? char + last.text : last.text + char;
  }
  return runs;
}

// Keeps a value such as "9A (26)" together, ordered by its own language.
const isolate = (text) => `\u2068${text}\u2069`;

// Draws one line of Hebrew or mixed text that ends at the given right edge.
function drawRtl(doc, value, right, y) {
  const runs = visualRuns(String(value));
  const widths = runs.map((run) => doc.widthOfString(run.text, WHOLE_RUN));
  let x = right - widths.reduce((sum, width) => sum + width, 0);
  runs.forEach((run, i) => {
    doc.text(run.text, x, y, WHOLE_RUN);
    x += widths[i];
  });
}

module.exports = { drawRtl, isolate, visualRuns };
