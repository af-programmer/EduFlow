const LETTERS = [
  [400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'],
  [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א'],
];

// 15 and 16 are written ט"ו and ט"ז.
function toHebrewLetters(number) {
  let rest = number;
  let text = '';
  while (rest > 0) {
    if (rest === 15 || rest === 16) return text + (rest === 15 ? 'טו' : 'טז');
    const [value, letter] = LETTERS.find(([v]) => v <= rest);
    text += letter;
    rest -= value;
  }
  return text;
}

// The school year that starts in autumn 2026 is תשפ"ז.
function hebrewYear(startYear) {
  const letters = toHebrewLetters((startYear + 3761) % 1000);
  return `${letters.slice(0, -1)}"${letters.slice(-1)}`;
}

function schoolYearLabel(startYear) {
  return `${hebrewYear(startYear)} (${startYear}-${startYear + 1})`;
}

module.exports = { toHebrewLetters, hebrewYear, schoolYearLabel };
