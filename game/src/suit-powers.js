// suit-powers.js: what each suit does when its card wins a trick.
// Winning is never only +1: the winning card's suit fires its power, so a
// trick can be worth a card, a shield, a swap or a turned lantern. Every
// power is printed on the card face, previewed before you play, and logged
// on the table when it fires. The Ferryman's AI values the same powers.

export const SUIT_POWERS = {
  moon: {
    name: "Moon turns",
    badge: "turns trump",
    text: "Moon win: the lit lantern rotates to the next suit at once.",
  },
  kite: {
    name: "Kite swap",
    badge: "+1 swap",
    text: "Kite win: gain a discard-and-draw swap.",
  },
  fish: {
    name: "Fish draw",
    badge: "draws a card",
    text: "Fish win: draw a card from the deck.",
  },
  leaf: {
    name: "Leaf shield",
    badge: "banks a shield",
    text: "Leaf win: bank a shield. Losing a trick while shielded pays +2.",
  },
  gust: {
    name: "Gust surge",
    badge: "+1 lantern",
    text: "Gust win: the wild wind lights one extra lantern.",
  },
};

export function powerOf(card) {
  return SUIT_POWERS[card.suit];
}

/**
 * Fire the winning card's power for one side. Mutates the match state and
 * returns log lines for the table. drawCard(side) and rotateTrump() are
 * supplied by main.js so this file stays about powers, not match flow.
 */
export function fireSuitPower(state, winnerSide, winningCard, helpers) {
  const power = powerOf(winningCard);
  const who = winnerSide === "you" ? "You" : "Ferryman";
  const lines = [];
  if (winningCard.suit === "fish") {
    const drawn = helpers.drawCard(winnerSide);
    lines.push(drawn
      ? `${who}: Fish draw, a fresh card joins the hand.`
      : `${who}: Fish draw, but the deck is empty.`);
  } else if (winningCard.suit === "kite") {
    if (winnerSide === "you") state.swapsLeft += 1;
    else state.ferrySwaps = (state.ferrySwaps ?? 0) + 1;
    lines.push(`${who}: Kite swap banked.`);
  } else if (winningCard.suit === "leaf") {
    if (winnerSide === "you") state.shieldYou += 1;
    else state.shieldFerry += 1;
    lines.push(`${who}: Leaf shield banked.`);
  } else if (winningCard.suit === "moon") {
    const next = helpers.rotateTrump();
    lines.push(`${who}: Moon turns the lit lantern to ${next}.`);
  } else if (winningCard.suit === "gust") {
    if (winnerSide === "you") state.bonusYou += 1;
    else state.bonusFerry += 1;
    lines.push(`${who}: Gust surge, +1 lantern.`);
  }
  return { power, lines };
}

/**
 * A banked Leaf shield pays out when its holder loses a trick: the shield
 * is spent and +2 lanterns are lit instead of a bare defeat. Returns the
 * log line, or null when no shield was held.
 */
export function spendShieldOnLoss(state, loserSide) {
  if (loserSide === "you" && state.shieldYou > 0) {
    state.shieldYou -= 1;
    state.bonusYou += 2;
    return "Your Leaf shield holds: +2 lanterns.";
  }
  if (loserSide === "ferry" && state.shieldFerry > 0) {
    state.shieldFerry -= 1;
    state.bonusFerry += 2;
    return "His Leaf shield holds: +2 lanterns.";
  }
  return null;
}

/**
 * Streaks: three trick wins in a row light a lantern surge bonus of +2.
 * Returns the log line on the third straight win, else null.
 */
export function noteStreak(state, winnerSide) {
  if (winnerSide === "you") {
    state.streakYou += 1;
    state.streakFerry = 0;
    if (state.streakYou % 3 === 0) {
      state.bonusYou += 2;
      return `Your streak of ${state.streakYou}: lantern surge +2.`;
    }
  } else {
    state.streakFerry += 1;
    state.streakYou = 0;
    if (state.streakFerry % 3 === 0) {
      state.bonusFerry += 2;
      return `His streak of ${state.streakFerry}: lantern surge +2.`;
    }
  }
  return null;
}

/** Rough lantern value of firing a suit power, for previews and the AI. */
export function powerValue(suit) {
  return { moon: 0.7, kite: 0.8, fish: 1.1, leaf: 1.4, gust: 1.0 }[suit] ?? 0;
}
