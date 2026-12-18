// trick-rules.js: who wins a trick, and which suit the lantern lights.
// The leader's suit is the suit to beat. The lit lantern suit is trump and
// beats the led suit; it rotates every three tricks, so a hand saved for one
// lantern may be worthless under the next. The Gust outranks every suit card
// but there is only one per side, and spending it early is its own gamble.

import { SUITS } from "./deck.js";

export const TRICKS_PER_MATCH = 9;
export const TARGET_SCORE = 21;

/** Trump suit for a 1-based trick number: tricks 1-3 Moon, 4-6 Kite, then Fish. */
export function trumpForTrick(trick) {
  const block = Math.floor((trick - 1) / 3) % SUITS.length;
  return SUITS[block].id;
}

/**
 * The lit lantern for a live match state. Two forces bend the rotation:
 * a Moon power win turns the lantern early (trumpShift), and the lantern
 * surge, once either side reaches 18, rotates trump every single trick
 * so the endgame never sits still.
 */
export function trumpSuitFor(state) {
  const trick = Math.min(state.trick, TRICKS_PER_MATCH);
  const block = state.surge
    ? trick - 1
    : Math.floor((trick - 1) / 3);
  return SUITS[(block + (state.trumpShift ?? 0)) % SUITS.length].id;
}

export const SURGE_SCORE = 18;

/** The suit that will be lit next, for the "rotates soon" warning. */
export function nextTrump(trick) {
  return trumpForTrick(trick + 3);
}

/**
 * Strength of a card inside one trick. Gust is highest. Trump beats the led
 * suit, the led suit beats everything else, and an off-suit card can never
 * win: playing one is a deliberate sacrifice to protect a combo card.
 */
export function trickStrength(card, ledSuit, trumpSuit) {
  if (card.suit === "gust") return 300 + card.value;
  if (card.suit === trumpSuit) return 200 + card.value;
  if (card.suit === ledSuit) return 100 + card.value;
  return card.value;
}

/**
 * Decide a trick from the two played cards.
 * Returns "leader" or "follower", plus a plain reason the table can show.
 */
export function decideTrick(leadCard, followCard, trumpSuit) {
  const ledSuit = leadCard.suit === "gust" ? trumpSuit : leadCard.suit;
  const leadPower = trickStrength(leadCard, ledSuit, trumpSuit);
  const followPower = trickStrength(followCard, ledSuit, trumpSuit);
  const winner = followPower > leadPower ? "follower" : "leader";
  return { winner, reason: trickReason(leadCard, followCard, trumpSuit, winner) };
}

function trickReason(leadCard, followCard, trumpSuit, winner) {
  const winning = winner === "leader" ? leadCard : followCard;
  if (winning.suit === "gust") return "the Gust blows every lantern sideways";
  if (winning.suit === trumpSuit) return "the lit lantern suit outshines the lead";
  if (winner === "follower") return "higher in the led suit";
  return "the led suit holds";
}

/** True when the follower's card would take the trick from the leader. */
export function canOvertake(leadCard, followCard, trumpSuit) {
  return decideTrick(leadCard, followCard, trumpSuit).winner === "follower";
}
