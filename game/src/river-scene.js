// river-scene.js: the festival river itself, drawn as layered inline SVG.
// Sky, moon, far hills, a pagoda bank, strings of festival lanterns, the
// Ferryman's boat and floating lanterns on reflecting water. The same file
// draws The Ferryman as a character with a face that changes with the
// match, plus the lantern bursts that celebrate a combo. No image files.

function stars() {
  let out = "";
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 181 + 40) % 1280;
    const y = 14 + ((i * 67) % 300);
    const r = i % 5 === 0 ? 2.1 : 1.2;
    const o = 0.35 + (i % 4) * 0.16;
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#e8ecff" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

function lanternString(x1, y1, x2, y2, sag, count, palette) {
  let out = `<path d="M${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.max(y1, y2) + sag} ${x2} ${y2}" stroke="#0d1433" stroke-width="3" fill="none"/>`;
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    const c = palette[i % palette.length];
    out += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">` +
      `<line x1="0" y1="0" x2="0" y2="9" stroke="#0d1433" stroke-width="2"/>` +
      `<ellipse cx="0" cy="22" rx="11" ry="14" fill="${c}"/>` +
      `<ellipse cx="0" cy="22" rx="5" ry="10" fill="#fff3cf" opacity="0.85"/>` +
      `<rect x="-6" y="7" width="12" height="4" rx="2" fill="#7a4a1e"/>` +
      `<rect x="-6" y="33" width="12" height="4" rx="2" fill="#7a4a1e"/></g>`;
  }
  return out;
}

function floatingLanterns() {
  const spots = [
    [90, 648, 1], [240, 682, 0.8], [420, 660, 0.65], [640, 690, 0.9],
    [860, 656, 0.7], [1060, 684, 1], [1200, 646, 0.75], [540, 700, 0.55],
    [760, 706, 0.6], [150, 706, 0.6],
  ];
  return spots.map(([x, y, s]) =>
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx="0" cy="16" rx="26" ry="6" fill="#ffb340" opacity="0.22"/>` +
    `<path d="M-20 8 L20 8 L13 18 L-13 18 Z" fill="#8a5a2b"/>` +
    `<rect x="-11" y="-14" width="22" height="22" rx="4" fill="#ffd98a"/>` +
    `<rect x="-11" y="-14" width="22" height="22" rx="4" fill="none" stroke="#b5762a" stroke-width="2"/>` +
    `<circle cx="0" cy="-3" r="5" fill="#fff7dd"/></g>`,
  ).join("");
}

function waterReflections() {
  let out = "";
  const cols = ["#ffb340", "#ffd98a", "#7fd4c1", "#e8ecff", "#ff9d7a"];
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 137 + 30) % 1240;
    const y = 596 + ((i * 41) % 112);
    const w = 18 + (i % 5) * 13;
    out += `<rect x="${x}" y="${y}" width="${w}" height="3" rx="1.5" fill="${cols[i % cols.length]}" opacity="${(0.1 + (i % 4) * 0.07).toFixed(2)}"/>`;
  }
  return out;
}

/** The whole backdrop, one SVG stretched over the stage behind the table. */
export function riverSceneSvg() {
  return `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0a0f2e"/><stop offset="0.55" stop-color="#16225c"/>
      <stop offset="1" stop-color="#1d2f6e"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b2a5e"/><stop offset="1" stop-color="#0d173f"/>
    </linearGradient>
    <radialGradient id="moonGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff3cf" stop-opacity="0.9"/>
      <stop offset="0.35" stop-color="#ffd98a" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#ffd98a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#sky)"/>
  ${stars()}
  <circle cx="640" cy="58" r="150" fill="url(#moonGlow)"/>
  <circle cx="640" cy="58" r="44" fill="#f7e7bd"/>
  <circle cx="624" cy="44" r="8" fill="#e6d2a2"/><circle cx="656" cy="74" r="6" fill="#e6d2a2"/>
  <circle cx="652" cy="38" r="4.4" fill="#e6d2a2"/>
  <path d="M0 470 L170 356 L330 438 L520 330 L700 430 L900 344 L1080 428 L1280 360 L1280 720 L0 720 Z" fill="#131e4a"/>
  <path d="M0 540 L220 452 L430 526 L660 440 L880 524 L1100 456 L1280 516 L1280 720 L0 720 Z" fill="#0e173c"/>
  <g fill="#0a112e">
    <path d="M96 452 l10 -64 10 64 Z"/><path d="M78 404 q38 -22 76 0 l-10 12 q-28 -14 -56 0 Z"/>
    <path d="M86 356 q30 -18 60 0 l-8 10 q-22 -12 -44 0 Z"/><rect x="112" y="316" width="8" height="30"/>
  </g>
  <g fill="#ffd98a"><rect x="108" y="420" width="7" height="10"/><rect x="120" y="420" width="7" height="10"/><rect x="112" y="380" width="7" height="9"/></g>
  <g fill="#0a112e">
    <path d="M1150 470 l8 -52 8 52 Z"/><path d="M1134 430 q32 -18 64 0 l-8 10 q-24 -12 -48 0 Z"/>
    <path d="M1142 392 q24 -14 48 0 l-7 9 q-17 -10 -34 0 Z"/>
  </g>
  <g fill="#ffd98a"><rect x="1160" y="442" width="6" height="9"/><rect x="1162" y="408" width="6" height="8"/></g>
  ${lanternString(-24, 4, 330, -14, 44, 6, ["#ff9d5c", "#ffd98a", "#ff7a6b", "#7fd4c1"])}
  ${lanternString(950, -14, 1304, 6, 44, 6, ["#ffd98a", "#ff7a6b", "#7fd4c1", "#ff9d5c"])}
  <rect y="584" width="1280" height="136" fill="url(#water)"/>
  <ellipse cx="640" cy="636" rx="90" ry="10" fill="#f7e7bd" opacity="0.16"/>
  <ellipse cx="640" cy="664" rx="60" ry="7" fill="#f7e7bd" opacity="0.12"/>
  ${waterReflections()}
  ${floatingLanterns()}
  <g transform="translate(88 556)">
    <path d="M-64 34 Q0 56 78 30 L62 52 Q0 70 -48 52 Z" fill="#5d3a1e"/>
    <rect x="-6" y="-16" width="5" height="52" fill="#4a2d16"/>
    <path d="M0 -16 L44 30 L0 30 Z" fill="#e8dcc0" opacity="0.92"/>
    <ellipse cx="6" cy="52" rx="70" ry="7" fill="#ffb340" opacity="0.14"/>
  </g>
  <g transform="translate(1196 566) scale(-1 1)">
    <path d="M-56 30 Q0 50 68 26 L54 46 Q0 62 -42 46 Z" fill="#4a2d16"/>
    <rect x="-4" y="-12" width="5" height="44" fill="#3a2210"/>
    <path d="M0 -12 L38 26 L0 26 Z" fill="#d9c49a" opacity="0.9"/>
    <ellipse cx="4" cy="46" rx="60" ry="6" fill="#ffb340" opacity="0.12"/>
  </g>
</svg>`;
}

const FACES = {
  calm: {
    eyes: `<circle cx="86" cy="96" r="5" fill="#23203a"/><circle cx="126" cy="96" r="5" fill="#23203a"/>`,
    brows: `<path d="M74 82 q12 -7 24 -2 M114 80 q12 -5 24 2" stroke="#4a3421" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    mouth: `<path d="M94 128 q12 8 24 0" stroke="#7a4a2b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    tilt: 0,
  },
  hunting: {
    eyes: `<path d="M76 98 q10 -8 20 0 M116 98 q10 -8 20 0" stroke="#23203a" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    brows: `<path d="M72 80 l26 8 M140 80 l-26 8" stroke="#4a3421" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    mouth: `<path d="M96 130 q10 -5 20 0" stroke="#7a4a2b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    tilt: -4,
  },
  winning: {
    eyes: `<path d="M76 94 q10 -10 20 0 M116 94 q10 -10 20 0" stroke="#23203a" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    brows: `<path d="M74 78 q12 -8 24 -3 M114 75 q12 -5 24 3" stroke="#4a3421" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    mouth: `<path d="M90 124 q16 16 32 0 q-4 14 -16 14 q-12 0 -16 -14 Z" fill="#7a3b2b"/>`,
    tilt: 3,
  },
  losing: {
    eyes: `<path d="M76 100 q10 7 20 0 M116 100 q10 7 20 0" stroke="#23203a" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    brows: `<path d="M74 84 q12 -10 24 -4 M114 80 q12 -6 24 4" stroke="#4a3421" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    mouth: `<path d="M96 134 q10 -7 20 0" stroke="#7a4a2b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    tilt: 6,
  },
};

/**
 * The Ferryman as a character: straw hat, beard, indigo robe, one hand on
 * his pole and a lit lantern hanging beside him. Mood swaps eyes, brows,
 * mouth and head tilt: calm, hunting, winning or losing.
 */
export function ferrymanSvg(mood = "calm") {
  const face = FACES[mood] ?? FACES.calm;
  return `<svg viewBox="0 0 212 240" aria-hidden="true">
  <ellipse cx="106" cy="228" rx="86" ry="10" fill="#0a0f28" opacity="0.55"/>
  <path d="M22 214 Q106 240 192 212 L176 232 Q106 250 38 232 Z" fill="#5d3a1e"/>
  <path d="M30 212 Q106 234 184 210" stroke="#8a5a2b" stroke-width="5" fill="none"/>
  <path d="M62 226 L70 138 Q106 122 142 138 L150 226 Q106 238 62 226 Z" fill="#274b73"/>
  <path d="M70 138 Q106 122 142 138 L138 162 Q106 148 74 162 Z" fill="#1d3a5c"/>
  <path d="M86 132 L106 176 L126 132 L118 128 L106 156 L94 128 Z" fill="#f6ecd7"/>
  <rect x="66" y="186" width="80" height="12" rx="5" fill="#b5762a"/>
  <path d="M72 146 Q40 168 34 200" stroke="#274b73" stroke-width="20" fill="none" stroke-linecap="round"/>
  <path d="M140 146 Q172 132 182 104" stroke="#274b73" stroke-width="20" fill="none" stroke-linecap="round"/>
  <line x1="186" y1="34" x2="176" y2="224" stroke="#7a4a1e" stroke-width="7" stroke-linecap="round"/>
  <circle cx="182" cy="106" r="11" fill="#e8c39a"/>
  <circle cx="34" cy="204" r="10" fill="#e8c39a"/>
  <g transform="rotate(${face.tilt} 106 96)">
    <path d="M66 78 Q64 140 84 152 Q106 164 128 152 Q148 140 146 78 Q106 60 66 78 Z" fill="#e8c39a"/>
    <path d="M70 124 Q76 160 106 168 Q136 160 142 124 Q130 148 106 148 Q82 148 70 124 Z" fill="#d9d4c8"/>
    <ellipse cx="106" cy="108" rx="7" ry="10" fill="#d9a878"/>
    ${face.eyes}${face.brows}${face.mouth}
    <ellipse cx="106" cy="66" rx="84" ry="17" fill="#c9a24d"/>
    <path d="M62 64 Q70 26 106 24 Q142 26 150 64 Q106 52 62 64 Z" fill="#dcb45e"/>
    <path d="M62 64 Q106 52 150 64 L148 74 Q106 62 64 74 Z" fill="#8a5a2b"/>
    <path d="M84 40 q22 -8 44 0 M78 52 q28 -9 56 0" stroke="#b5762a" stroke-width="3" fill="none"/>
  </g>
  <g transform="translate(24 150)">
    <line x1="6" y1="-34" x2="6" y2="-12" stroke="#7a4a1e" stroke-width="4"/>
    <ellipse cx="6" cy="12" rx="17" ry="22" fill="#ffb340"/>
    <ellipse cx="6" cy="12" rx="8" ry="15" fill="#fff3cf"/>
    <rect x="-3" y="-13" width="18" height="6" rx="3" fill="#7a4a1e"/>
    <rect x="-3" y="31" width="18" height="6" rx="3" fill="#7a4a1e"/>
    <circle cx="6" cy="12" r="30" fill="#ffb340" opacity="0.18"/>
  </g>
</svg>`;
}

/** A burst of small lanterns rising from one point, for combos and powers. */
export function lanternBurst(layer, xPercent, count = 14) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement("span");
    spark.className = "burst-lantern";
    spark.style.left = `${xPercent + (Math.random() * 16 - 8)}%`;
    spark.style.setProperty("--drift", `${Math.random() * 90 - 45}px`);
    spark.style.setProperty("--rise", `${150 + Math.random() * 130}px`);
    spark.style.animationDelay = `${Math.random() * 0.25}s`;
    layer.appendChild(spark);
    window.setTimeout(() => spark.remove(), 2100);
  }
}

/** Rows of lanterns that rise across the win screen and stay lit. */
export function risingLanterns(layer, count = 18) {
  layer.innerHTML = "";
  for (let i = 0; i < count; i += 1) {
    const lantern = document.createElement("span");
    lantern.className = "rising-lantern";
    lantern.style.left = `${3 + (i * 94) / count + (i % 3) * 1.6}%`;
    lantern.style.setProperty("--rise-to", `${46 + ((i * 37) % 40)}%`);
    lantern.style.animationDelay = `${(i % 6) * 0.28}s`;
    lantern.style.setProperty("--scale", String(0.65 + (i % 4) * 0.22));
    layer.appendChild(lantern);
  }
}
