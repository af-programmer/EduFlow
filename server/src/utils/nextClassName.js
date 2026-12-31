const { toHebrewLetters } = require('./hebrewYear');

const QUOTES = '["\'״׳]?';

function hebrewCode(code) {
  return /^\d+$/.test(code) ? toHebrewLetters(Number(code)) : null;
}

// '9A' -> '10A', 'ט1' -> 'י1', 'י"א 2' -> 'יב 2'. Returns null when the name does not start with its level.
function nextClassName(name, fromCode, toCode) {
  if (name.startsWith(fromCode)) return toCode + name.slice(fromCode.length);

  const from = hebrewCode(fromCode);
  const to = hebrewCode(toCode);
  if (!from || !to) return null;
  const match = name.match(new RegExp(`^${[...from].join(QUOTES)}${QUOTES}(?=[\\d\\s-]|$)`));
  return match ? to + name.slice(match[0].length) : null;
}

module.exports = { nextClassName };
