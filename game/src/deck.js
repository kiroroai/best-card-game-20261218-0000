// deck.js: the four festival suits, the Gust, and dealing a fair nine-trick match.
// A suit is a shape and a colour together, never colour alone: a crescent Moon,
// a diamond Kite, a Fish silhouette and a Leaf. Values run 1 to 9 in every suit.

export const SUITS = [
  { id: "moon", name: "Moon", color: "#d99a16" },
  { id: "kite", name: "Kite", color: "#c93b3b" },
  { id: "fish", name: "Fish", color: "#12808a" },
  { id: "leaf", name: "Leaf", color: "#4d8f3a" },
];

export const SUIT_BY_ID = Object.fromEntries(SUITS.map((suit) => [suit.id, suit]));

/** One card. The Gust is a wild wind card: suit "gust", value 10, one per side. */
export function makeCard(suit, value) {
  return { id: `${suit}-${value}`, suit, value };
}

export function gustCard(owner) {
  return { id: `gust-${owner}`, suit: "gust", value: 10 };
}

/** The full 36 card festival deck, before shuffling. */
export function buildDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= 9; value += 1) cards.push(makeCard(suit.id, value));
  }
  return cards;
}

/** Small seeded generator so screenshot states and tests can replay a deal. */
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffle(cards, random) {
  const out = [...cards];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Deal a match: five suit cards plus the Gust each (a six card hand), the
 * remaining 26 suit cards as the draw deck. Nine tricks consume 18 cards;
 * both players draw after each trick while the deck lasts, so hands stay
 * full early and thin out for the last tricks, when combos are decided.
 */
export function dealMatch(random) {
  const deck = shuffle(buildDeck(), random);
  const you = [...deck.splice(0, 5), gustCard("you")];
  const ferry = [...deck.splice(0, 5), gustCard("ferry")];
  return { you: sortHand(you), ferry: sortHand(ferry), deck };
}

/** Sort by suit then value, Gust last, so a hand reads at a glance. */
export function sortHand(hand) {
  const order = { moon: 0, kite: 1, fish: 2, leaf: 3, gust: 4 };
  return [...hand].sort((a, b) => order[a.suit] - order[b.suit] || a.value - b.value);
}

export function cardLabel(card) {
  if (card.suit === "gust") return "Gust, the wild wind";
  return `${card.value} of ${SUIT_BY_ID[card.suit].name}`;
}
