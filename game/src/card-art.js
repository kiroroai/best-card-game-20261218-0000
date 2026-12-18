// card-art.js: original suit glyphs drawn as inline SVG, one shape per suit.
// Moon is a crescent, Kite a diamond with a tail, Fish a side silhouette with
// an eye, Leaf a veined leaf, Gust a spiral of wind. Shape plus colour means
// a suit reads even in a shrunk screenshot or for a colour-blind player.

const GLYPHS = {
  moon: `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="M50 4 a46 46 0 1 0 0 92 a46 46 0 1 0 0 -92 Z M74 15 a35 35 0 1 0 0 70 a35 35 0 1 0 0 -70 Z" fill="#d99a16"/><circle cx="80" cy="24" r="5" fill="#d99a16"/></svg>`,
  kite: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 L86 42 L50 80 L14 42 Z" fill="#c93b3b"/><path d="M50 4 L50 80 M14 42 L86 42" stroke="#f6ecd7" stroke-width="4"/><path d="M50 80 q-8 10 2 16" stroke="#c93b3b" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
  fish: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M6 50 Q34 18 62 26 L92 8 Q84 50 92 92 L62 74 Q34 82 6 50 Z" fill="#12808a"/><circle cx="28" cy="44" r="6" fill="#f6ecd7"/><path d="M44 32 Q54 50 44 68" stroke="#f6ecd7" stroke-width="4" fill="none"/></svg>`,
  leaf: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M82 10 Q20 14 14 66 Q12 86 30 84 Q78 80 82 10 Z" fill="#4d8f3a"/><path d="M24 78 Q48 46 76 20" stroke="#f6ecd7" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  gust: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 34 H58 a14 14 0 1 0 -14 -14 M8 56 H72 a14 14 0 1 1 -14 14 M18 78 H44" stroke="#eaf2ff" stroke-width="8" fill="none" stroke-linecap="round"/></svg>`,
};

export function suitGlyph(suit) {
  return GLYPHS[suit] ?? GLYPHS.moon;
}

/** Build one card element. Interactive cards are real buttons. */
export function cardElement(card, options = {}) {
  const el = document.createElement(options.interactive ? "button" : "div");
  el.className = `card suit-${card.suit}`;
  if (options.trump) el.classList.add("is-trump");
  if (options.extraClass) el.classList.add(options.extraClass);
  if (options.interactive) el.type = "button";
  el.dataset.cardId = card.id;
  const name = card.suit === "gust" ? "Gust" : card.suit[0].toUpperCase() + card.suit.slice(1);
  el.setAttribute("aria-label", card.suit === "gust" ? "Gust, wild card" : `${card.value} of ${name}`);
  el.innerHTML =
    `<span class="value">${card.suit === "gust" ? "G" : card.value}</span>` +
    `<span class="glyph">${suitGlyph(card.suit)}</span>` +
    `<span class="suit-name">${name}${card.suit === "gust" ? " wild" : ""}</span>` +
    (options.keyHint ? `<span class="key-hint">${options.keyHint}</span>` : "") +
    (options.trump ? `<span class="trump-dot" aria-hidden="true"></span>` : "");
  return el;
}

/** A captured card shrunk to a pile chip: value plus glyph, still readable. */
export function miniCardElement(card) {
  const el = document.createElement("span");
  el.className = "mini";
  el.title = card.suit === "gust" ? "Gust" : `${card.value} of ${card.suit}`;
  el.innerHTML = `${card.suit === "gust" ? "G" : card.value}${suitGlyph(card.suit)}`;
  return el;
}
