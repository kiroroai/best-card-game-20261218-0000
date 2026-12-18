// lantern-score.js: turning captured cards into lit lanterns.
// Winning a trick captures both cards. The same captured card can score in
// several combos at once (a 5 of Fish can complete a Fish trio, a 4-5-6 run
// and a pair of 5s), which is the heart of the game: a card is worth what it
// completes, not just whether it wins the trick it is played in.

export const POINTS = { trick: 1, pair: 2, trio: 3, run: 4 };

/**
 * Score one player's captured pile.
 * captured: array of cards won. tricksWon: how many tricks they took.
 * Returns the total plus a breakdown the table shows line by line.
 */
export function scoreCaptured(captured, tricksWon, bonus = 0) {
  const suitCards = captured.filter((card) => card.suit !== "gust");
  const pairs = countPairs(suitCards);
  const trios = countTrios(suitCards);
  const runs = countRuns(suitCards);
  const breakdown = {
    tricks: tricksWon * POINTS.trick,
    pairs: pairs * POINTS.pair,
    trios: trios * POINTS.trio,
    runs: runs * POINTS.run,
    powers: bonus,
  };
  const total = breakdown.tricks + breakdown.pairs + breakdown.trios + breakdown.runs + breakdown.powers;
  return { total, breakdown, counts: { pairs, trios, runs } };
}

/** Pairs: two captured cards sharing a value in different suits, +2 each. */
export function countPairs(cards) {
  const suitsByValue = new Map();
  for (const card of cards) {
    if (!suitsByValue.has(card.value)) suitsByValue.set(card.value, new Set());
    suitsByValue.get(card.value).add(card.suit);
  }
  let pairs = 0;
  for (const suits of suitsByValue.values()) pairs += Math.floor(suits.size / 2);
  return pairs;
}

/** Trios: every three captured cards of one suit, +3 each. */
export function countTrios(cards) {
  const bySuit = new Map();
  for (const card of cards) bySuit.set(card.suit, (bySuit.get(card.suit) ?? 0) + 1);
  let trios = 0;
  for (const count of bySuit.values()) trios += Math.floor(count / 3);
  return trios;
}

/**
 * Runs: three consecutive values present in the pile, +4 each, counted
 * greedily from the lowest value so 3-4-5-6 is one run, not two overlaps.
 */
export function countRuns(cards) {
  const values = new Set(cards.map((card) => card.value));
  let runs = 0;
  for (let start = 1; start <= 7; start += 1) {
    if (values.has(start) && values.has(start + 1) && values.has(start + 2)) {
      runs += 1;
      values.delete(start);
      values.delete(start + 1);
      values.delete(start + 2);
    }
  }
  return runs;
}

/**
 * What capturing these extra cards would add to a pile, combos included.
 * The Ferryman and the combo banner both reason with this one number.
 */
export function captureGain(captured, tricksWon, extraCards) {
  const before = scoreCaptured(captured, tricksWon).total;
  const after = scoreCaptured([...captured, ...extraCards], tricksWon + 1).total;
  return after - before;
}

/** Names of combos a capture just completed, for the banner text. */
export function newCombos(captured, tricksWon, extraCards) {
  const before = scoreCaptured(captured, tricksWon).counts;
  const after = scoreCaptured([...captured, ...extraCards], tricksWon + 1).counts;
  const names = [];
  if (after.runs > before.runs) names.push("Run +4");
  if (after.trios > before.trios) names.push("Trio +3");
  if (after.pairs > before.pairs) names.push("Pair +2");
  return names;
}
