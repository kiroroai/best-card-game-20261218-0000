// card-art.js: every card carries a small painted scene, not a lone glyph.
// Moon sails over lantern water, Kite flies above festival rooftops, Fish
// swims through reeds and bubbles, Leaf hangs from a branch with a lantern,
// Gust spirals over waves. Shape plus colour plus scene means a suit reads
// at thumbnail size and for a colour-blind player. The power badge at the
// foot of each card says what winning with that suit does.

import { SUIT_POWERS } from "./suit-powers.js";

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

/* One painted scene per suit, 120 by 92, clipped to the card's art window.
   The value pip count in the corner of the scene repeats the number as
   lantern dots, so value reads even when the numeral is small. */
const SCENES = {
  moon: `<rect width="120" height="92" fill="#1d2a5e"/>
    <circle cx="16" cy="14" r="1.8" fill="#e8ecff"/><circle cx="44" cy="9" r="1.4" fill="#e8ecff"/>
    <circle cx="104" cy="12" r="1.8" fill="#e8ecff"/><circle cx="88" cy="26" r="1.3" fill="#e8ecff"/>
    <path fill-rule="evenodd" d="M78 8 a26 26 0 1 0 0 52 a26 26 0 1 0 0 -52 Z M92 15 a20 20 0 1 0 0 38 a20 20 0 1 0 0 -38 Z" fill="#f2c14e"/>
    <circle cx="98" cy="18" r="3" fill="#f2c14e"/>
    <rect y="64" width="120" height="28" fill="#14224e"/>
    <path d="M8 74 h34 M58 80 h40 M20 86 h26" stroke="#ffd98a" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
    <g transform="translate(34 58)"><path d="M-20 10 Q0 18 24 8 L18 16 Q0 22 -14 16 Z" fill="#5d3a1e"/>
    <rect x="-2" y="-14" width="3" height="24" fill="#4a2d16"/><path d="M1 -14 L18 8 L1 8 Z" fill="#f6ecd7"/>
    <ellipse cx="-12" cy="2" rx="5" ry="7" fill="#ffb340"/></g>
    <ellipse cx="92" cy="76" rx="7" ry="9" fill="#ff9d5c"/><ellipse cx="108" cy="84" rx="5" ry="7" fill="#ffd98a"/>`,
  kite: `<rect width="120" height="92" fill="#f2d8b8"/>
    <circle cx="102" cy="16" r="10" fill="#ffb340"/>
    <path d="M0 92 L0 70 L22 58 L44 70 L44 92 Z" fill="#7a4a3a"/>
    <path d="M40 92 L40 76 L66 64 L92 76 L92 92 Z" fill="#8a5a44"/>
    <path d="M88 92 L88 72 L106 62 L120 70 L120 92 Z" fill="#6e4034"/>
    <g fill="#ffd98a"><rect x="14" y="74" width="7" height="9"/><rect x="58" y="78" width="7" height="9"/><rect x="100" y="76" width="7" height="9"/></g>
    <path d="M-4 58 L24 44 L48 58 L44 64 L24 52 L0 64 Z" fill="#4a2d3a"/>
    <path d="M36 70 L66 56 L96 70 L92 76 L66 64 L40 76 Z" fill="#4a2d3a"/>
    <g transform="translate(58 30)"><path d="M0 -24 L20 0 L0 26 L-20 0 Z" fill="#c93b3b"/>
    <path d="M0 -24 L20 0 L0 0 Z" fill="#e05a4e"/><path d="M0 26 L-20 0 L0 0 Z" fill="#a52e2e"/>
    <path d="M0 -24 L0 26 M-20 0 L20 0" stroke="#f6ecd7" stroke-width="2.4"/>
    <path d="M0 26 q-8 12 2 20 q8 7 0 16" stroke="#c93b3b" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-6 40 l10 4 l-8 6 Z M-2 56 l10 4 l-8 6 Z" fill="#ffb340"/></g>
    <path d="M8 22 q8 -6 16 0 M92 34 q8 -6 16 0" stroke="#7a4a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  fish: `<rect width="120" height="92" fill="#0f5f6e"/>
    <path d="M0 14 Q20 4 40 14 T80 14 T120 14 L120 0 L0 0 Z" fill="#12808a"/>
    <g stroke="#2e9e6b" stroke-width="4" fill="none" stroke-linecap="round">
    <path d="M12 92 Q8 66 16 48"/><path d="M24 92 Q28 70 20 56"/><path d="M104 92 Q100 68 108 50"/></g>
    <ellipse cx="16" cy="44" rx="5" ry="9" fill="#7a4a2b"/>
    <g><path d="M18 52 Q46 24 76 34 L102 16 Q94 52 102 88 L76 68 Q46 80 18 52 Z" fill="#17a2b0"/>
    <path d="M18 52 Q46 24 76 34 L84 28 Q60 46 40 60 Q26 58 18 52 Z" fill="#7fd4c1" opacity="0.55"/>
    <circle cx="38" cy="46" r="5" fill="#f6ecd7"/><circle cx="38" cy="46" r="2.4" fill="#23203a"/>
    <path d="M56 36 Q66 52 56 68 M72 34 Q80 52 72 70" stroke="#0f5f6e" stroke-width="3.4" fill="none"/>
    <path d="M48 62 q10 10 24 6 q-8 10 -20 6 q-6 -4 -4 -12 Z" fill="#ffb340"/></g>
    <g fill="#eaf7ff" opacity="0.8"><circle cx="30" cy="30" r="3.4"/><circle cx="42" cy="20" r="2.4"/>
    <circle cx="94" cy="30" r="2.8"/><circle cx="104" cy="42" r="2"/></g>
    <path d="M0 92 Q30 82 60 90 T120 88 L120 92 Z" fill="#0a4652"/>`,
  leaf: `<rect width="120" height="92" fill="#dcebc8"/>
    <circle cx="18" cy="16" r="12" fill="#fff3cf"/>
    <path d="M-6 92 Q30 60 66 66 T126 58 L126 92 Z" fill="#7fae56"/>
    <path d="M-6 92 Q36 72 74 76 T126 72 L126 92 Z" fill="#5d8f3e"/>
    <path d="M118 4 Q76 16 44 44" stroke="#6e4a2b" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g><path d="M96 8 Q62 12 56 44 Q54 60 70 58 Q94 52 96 8 Z" fill="#4d8f3a"/>
    <path d="M64 52 Q78 30 92 14" stroke="#dcebc8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M70 42 l-8 -2 M78 32 l-8 -3 M85 22 l-7 -3" stroke="#dcebc8" stroke-width="2" stroke-linecap="round"/></g>
    <path d="M52 34 Q34 38 32 54 Q32 64 42 62 Q52 56 52 34 Z" fill="#6fae4e"/>
    <path d="M110 30 Q96 34 94 48 Q94 56 102 54 Q110 48 110 30 Z" fill="#6fae4e"/>
    <g transform="translate(30 58)"><line x1="0" y1="-16" x2="0" y2="-6" stroke="#6e4a2b" stroke-width="3"/>
    <ellipse cx="0" cy="6" rx="10" ry="13" fill="#ffb340"/><ellipse cx="0" cy="6" rx="4.6" ry="8" fill="#fff3cf"/>
    <rect x="-5" y="-8" width="10" height="4" rx="2" fill="#7a4a1e"/></g>
    <g fill="#e05a7a"><circle cx="86" cy="76" r="4"/><circle cx="98" cy="82" r="3.2"/><circle cx="58" cy="84" r="3.2"/></g>`,
  gust: `<rect width="120" height="92" fill="#274b73"/>
    <circle cx="104" cy="14" r="1.8" fill="#e8ecff"/><circle cx="20" cy="10" r="1.5" fill="#e8ecff"/>
    <path d="M10 30 H64 a13 13 0 1 0 -13 -13 M6 52 H84 a13 13 0 1 1 -13 13 M16 72 H48" stroke="#eaf2ff" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M78 22 q10 -8 20 0 M88 66 q10 -8 20 0" stroke="#7fd4c1" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <g transform="translate(88 40) rotate(18)"><ellipse cx="0" cy="0" rx="9" ry="12" fill="#ffb340"/>
    <ellipse cx="0" cy="0" rx="4" ry="7" fill="#fff3cf"/><rect x="-4" y="-14" width="8" height="4" rx="2" fill="#7a4a1e"/></g>
    <path d="M0 92 Q20 80 40 88 T80 88 T120 86 L120 92 Z" fill="#1d3a5c"/>
    <path d="M8 84 h30 M66 80 h34" stroke="#7fd4c1" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`,
};

function valuePips(value) {
  let dots = "";
  for (let i = 0; i < Math.min(value, 9); i += 1) {
    const x = 108 - (i % 3) * 9;
    const y = 80 - Math.floor(i / 3) * 9;
    dots += `<circle cx="${x}" cy="${y}" r="3" fill="#fff3cf" stroke="#b5762a" stroke-width="1"/>`;
  }
  return dots;
}

export function cardScene(card) {
  const scene = SCENES[card.suit] ?? SCENES.moon;
  const pips = card.suit === "gust" ? "" : valuePips(card.value);
  return `<svg viewBox="0 0 120 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene}${pips}</svg>`;
}

/**
 * Build one card element: big value, painted scene, suit name and the
 * suit power badge. Trump cards and 9s carry a foil sheen. Interactive
 * cards are real buttons with a key hint.
 */
export function cardElement(card, options = {}) {
  const el = document.createElement(options.interactive ? "button" : "div");
  el.className = `card suit-${card.suit}`;
  if (options.trump) el.classList.add("is-trump");
  if (card.value === 9 || card.suit === "gust") el.classList.add("is-rare");
  if (options.extraClass) el.classList.add(options.extraClass);
  if (options.interactive) el.type = "button";
  el.dataset.cardId = card.id;
  const name = card.suit === "gust" ? "Gust" : card.suit[0].toUpperCase() + card.suit.slice(1);
  const power = SUIT_POWERS[card.suit];
  el.setAttribute(
    "aria-label",
    card.suit === "gust"
      ? `Gust, wild card. ${power.text}`
      : `${card.value} of ${name}. ${power.text}`,
  );
  el.innerHTML =
    `<span class="card-top"><span class="value">${card.suit === "gust" ? "G" : card.value}</span>` +
    `<span class="top-glyph">${suitGlyph(card.suit)}</span>` +
    (options.keyHint ? `<span class="key-hint">${options.keyHint}</span>` : "") +
    `</span>` +
    `<span class="art">${cardScene(card)}</span>` +
    `<span class="card-foot"><span class="suit-name">${name}${card.suit === "gust" ? " wild" : ""}</span>` +
    `<span class="power-badge">${power.badge}</span></span>` +
    (options.trump ? `<span class="trump-tag">trump</span>` : "") +
    `<span class="foil" aria-hidden="true"></span>`;
  return el;
}

/** A captured card shrunk to a pile chip: value plus glyph, still readable. */
export function miniCardElement(card) {
  const el = document.createElement("span");
  el.className = `mini suit-${card.suit}`;
  el.title = card.suit === "gust" ? "Gust" : `${card.value} of ${card.suit}`;
  el.innerHTML = `${card.suit === "gust" ? "G" : card.value}${suitGlyph(card.suit)}`;
  return el;
}
