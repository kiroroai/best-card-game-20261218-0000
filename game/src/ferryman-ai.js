// ferryman-ai.js: The Ferryman, an opponent you can read and counter.
// His hand is face up and his intent badge is honest: the same intent that
// the badge announces is the weight his card choice actually uses. Read the
// badge, look at his open hand, and you can bait the card he is protecting
// or starve the combo he is hunting.

import { SUIT_BY_ID } from "./deck.js";
import { captureGain } from "./lantern-score.js";
import { powerValue } from "./suit-powers.js";
import { canOvertake, trumpSuitFor } from "./trick-rules.js";

/**
 * The Ferryman's current intent, derived from his hand and captured pile.
 * This one function feeds both the badge on the table and his decisions,
 * so the badge can never lie about the logic underneath.
 */
export function ferrymanIntent(state) {
  const trump = trumpSuitFor(state);
  const huntedSuit = suitOneFromTrio(state.capturedFerry);
  const pairValue = valueOneFromPair(state.capturedFerry);
  const highTrump = state.handFerry.filter((c) => c.suit === trump && c.value >= 7);
  if ((state.streakFerry ?? 0) >= 2) {
    return { id: "streak", label: "intent: chasing a streak surge" };
  }
  if (state.surge) {
    return { id: "surge", label: "intent: riding the lantern surge", suit: trump };
  }
  if ((state.shieldFerry ?? 0) > 0 && huntedSuit) {
    return {
      id: "shielded-hunt",
      label: `intent: shielded, hunting a ${SUIT_BY_ID[huntedSuit].name} trio`,
      suit: huntedSuit,
    };
  }
  if (state.trick >= 8 && highTrump.length > 0) {
    return { id: "strike", label: "intent: will strike with trump", suit: trump };
  }
  if (huntedSuit) {
    return {
      id: "trio",
      label: `intent: hunting a ${SUIT_BY_ID[huntedSuit].name} trio`,
      suit: huntedSuit,
    };
  }
  if (pairValue) {
    return { id: "pair", label: `intent: hunting a pair of ${pairValue}s`, value: pairValue };
  }
  if (highTrump.length > 0) {
    return { id: "save-trump", label: "intent: saving trump", suit: trump };
  }
  if (state.handFerry.some((c) => c.suit === "gust")) {
    return { id: "gust", label: "intent: holding the Gust" };
  }
  return { id: "drift", label: "intent: reading the river" };
}

function suitOneFromTrio(captured) {
  const counts = {};
  for (const card of captured) {
    if (card.suit !== "gust") counts[card.suit] = (counts[card.suit] ?? 0) + 1;
  }
  return Object.keys(counts).find((suit) => counts[suit] % 3 === 2) ?? null;
}

function valueOneFromPair(captured) {
  const suits = {};
  for (const card of captured) {
    if (card.suit === "gust") continue;
    suits[card.value] = suits[card.value] ?? new Set();
    suits[card.value].add(card.suit);
  }
  const found = Object.entries(suits).find(([, set]) => set.size === 1);
  return found ? Number(found[0]) : null;
}

/** What a card is worth kept in hand: combo promise plus trump strength. */
export function keepValue(card, state) {
  const trump = trumpSuitFor(state);
  let value = card.value * 0.16;
  if (card.suit === "gust") value += 2.1;
  if (card.suit === trump) value += 0.9 + card.value * 0.12;
  const sameSuit = state.capturedFerry.filter((c) => c.suit === card.suit).length;
  if (sameSuit % 3 === 2) value += 1.8;
  const sameValue = state.capturedFerry.some((c) => c.value === card.value && c.suit !== card.suit);
  if (sameValue) value += 1.2;
  return value;
}

/**
 * Choose the Ferryman's card. When following, he weighs the lanterns a
 * capture would light against the card he must spend; his announced intent
 * bends that weighing (a trump-saver only spends trump on a rich capture, a
 * trio hunter reaches for his suit). When leading, he leads cheaply toward
 * his hunt and keeps his teeth for your lead.
 */
export function chooseFerrymanCard(state, leadCard) {
  const trump = trumpSuitFor(state);
  const intent = ferrymanIntent(state);
  let best = null;
  let bestScore = -Infinity;
  for (const card of state.handFerry) {
    let score = -keepValue(card, state);
    if (leadCard) {
      if (canOvertake(leadCard, card, trump)) {
        score += captureGain(state.capturedFerry, state.tricksFerry, [leadCard, card]) * 1.3;
        // Winning fires the card's suit power, and a third straight win
        // lights the streak surge: both are worth real lanterns to him.
        score += powerValue(card.suit);
        if ((state.streakFerry ?? 0) >= 2) score += 2.0;
        if (card.suit === "leaf" && (state.shieldFerry ?? 0) > 0) score -= 0.8;
        // Capturing also denies you the same two cards and their combos.
        score += captureGain(state.capturedYou, state.tricksYou, [leadCard, card]) * 0.45;
        if (intent.id === "save-trump" && card.suit === trump) score -= 1.7;
        if (intent.id === "trio" && (leadCard.suit === intent.suit || card.suit === intent.suit)) score += 1.4;
        if (intent.id === "pair" && (leadCard.value === intent.value || card.value === intent.value)) score += 1.2;
      } else {
        // Losing on purpose: shed the card that helps you least if you capture it.
        score -= captureGain(state.capturedYou, state.tricksYou, [leadCard, card]) * 0.55;
        if (intent.id === "trio" && card.suit === intent.suit) score -= 1.6;
      }
    } else {
      // Leading: a strong lead forces you to spend trump or concede both
      // cards, so he leads with weight, steers toward his hunt, and avoids
      // offering a card that completes your combos if you take it.
      score += card.suit === "gust" ? -2.4 : card.value * 0.34;
      if (card.suit === trump) score += 1.5;
      // A lead he expects to hold also fires its power, so Fish and Leaf
      // leads tempt him more than their face value suggests.
      score += powerValue(card.suit) * 0.55;
      if (intent.id === "streak") score += card.value * 0.22;
      score -= captureGain(state.capturedYou, state.tricksYou, [card]) * 0.45;
      const ownSuit = state.capturedFerry.filter((c) => c.suit === card.suit).length;
      if (ownSuit % 3 === 2) score += 1.1;
      if (state.capturedFerry.some((c) => c.value === card.value && c.suit !== card.suit)) score += 0.8;
      if (intent.id === "trio" && card.suit === intent.suit) score += 1.2;
      if (intent.id === "strike" && card.suit === trump && card.value >= 8) score += 2.2;
      if (intent.id === "save-trump" && card.suit === trump) score -= 1.6;
    }
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  return { card: best, intent };
}
