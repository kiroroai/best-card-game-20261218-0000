// main.js: match flow for Nine Lanterns, wiring rules, AI, table and sound.
// Nine tricks against The Ferryman. The winner of a trick captures both
// cards and leads the next; captured cards light lanterns through pairs,
// trios and runs. Reaching 21 wins early; otherwise most lanterns after
// trick 9 wins, so a 20 to 18 finish is a real win, not a missed target.

import { cardLabel, dealMatch, gustCard, makeCard, seededRandom, sortHand, SUIT_BY_ID } from "./deck.js";
import { canOvertake, decideTrick, SURGE_SCORE, TARGET_SCORE, TRICKS_PER_MATCH, trumpSuitFor } from "./trick-rules.js";
import { captureGain, newCombos, scoreCaptured } from "./lantern-score.js";
import { chooseFerrymanCard } from "./ferryman-ai.js";
import { fireSuitPower, noteStreak, powerOf, spendShieldOnLoss } from "./suit-powers.js";
import { lanternBurst } from "./river-scene.js";
import { hideOverlay, renderTable, setPreview, showBanner, showOverlay } from "./render-table.js";
import { bindKeyboard } from "./input.js";
import { setSoundEnabled, soundEnabled, sounds } from "./audio.js";

let state;
let ui;
let timers = [];

function freshState(random) {
  const dealt = dealMatch(random);
  return {
    trick: 1,
    leader: "ferry", // his river, his first lead: you read his intent at once
    handYou: dealt.you,
    handFerry: dealt.ferry,
    deck: dealt.deck,
    capturedYou: [],
    capturedFerry: [],
    tricksYou: 0,
    tricksFerry: 0,
    playedYou: null,
    playedFerry: null,
    swapsLeft: 3,
    ferrySwaps: 0,
    shieldYou: 0,
    shieldFerry: 0,
    bonusYou: 0,
    bonusFerry: 0,
    streakYou: 0,
    streakFerry: 0,
    trumpShift: 0,
    surge: false,
    log: [],
    phase: "title",
  };
}

function totalOf(side) {
  return side === "you"
    ? scoreCaptured(state.capturedYou, state.tricksYou, state.bonusYou).total
    : scoreCaptured(state.capturedFerry, state.tricksFerry, state.bonusFerry).total;
}

function pushLog(lines) {
  for (const line of lines) if (line) state.log.push(line);
  state.log = state.log.slice(-6);
}

function freshUi() {
  return {
    selectedId: null,
    swapMode: false,
    trickWinner: null,
    turnNote: "Your lead. Pick a card.",
    canPlay: false,
    canSwap: false,
    justDealt: false,
    previewText: "",
    onPickCard: pickCard,
    onPreviewCard: previewCard,
  };
}

function later(fn, ms) {
  timers.push(window.setTimeout(fn, ms));
}

function clearTimers() {
  timers.forEach((id) => window.clearTimeout(id));
  timers = [];
}

function draw() {
  ui.canPlay = state.phase === "await-you" && !ui.swapMode;
  ui.canSwap = state.phase === "await-you" && state.deck.length > 0;
  renderTable(state, ui);
}

function startMatch(seed) {
  clearTimers();
  state = freshState(seed ? seededRandom(seed) : Math.random);
  ui = freshUi();
  state.phase = "await-ferry";
  ui.turnNote = "The Ferryman leads the first trick on his own river.";
  ui.justDealt = true;
  hideOverlay();
  sounds.deal();
  draw();
  ui.justDealt = false;
  later(ferrymanLeads, 700);
}

function showTitle() {
  state = freshState(seededRandom(20261218));
  ui = freshUi();
  draw();
  showOverlay({
    mood: "title",
    title: "Nine Lanterns",
    body:
      "Beat The Ferryman over nine tricks, or let a trick drift. Captured cards light lanterns " +
      "as pairs, trios and runs, and the winning suit fires its power: Fish draws, Leaf shields, " +
      "Moon turns trump. His hand is face up. His intent never lies.",
    chips: ["<b>9</b> tricks", "<b>21</b> wins early", "pair <b>+2</b>", "trio <b>+3</b>", "run <b>+4</b>", "streak <b>+2</b>", "surge at <b>18</b>"],
    note: "Swap: discard and draw, 3 per match, more from Kite wins. Gust: one wild card each.",
    button: "Light the first lantern",
  });
}

/* The consequence of playing one card, computed from the live state with
   the same captureGain and newCombos the resolver uses, so the preview can
   never promise a combo the scoring would not light. Shown on hover, focus
   and selection: the dilemma is readable before the card is spent. */
function previewText(card) {
  const trump = trumpSuitFor(state);
  const name = cardLabel(card);
  if (state.leader === "ferry" && state.playedFerry) {
    const led = state.playedFerry;
    if (canOvertake(led, card, trump)) {
      const gain = captureGain(state.capturedYou, state.tricksYou, [led, card]);
      const combos = newCombos(state.capturedYou, state.tricksYou, [led, card]);
      const total = totalOf("you") + gain;
      const comboText = combos.length ? ` · ${combos.join(" and ")}` : "";
      const early = total >= TARGET_SCORE ? ` · reaches ${total}, wins early` : "";
      const streak = state.streakYou >= 2 ? " · streak surge +2" : "";
      return `${name} wins · +${gain} lanterns${comboText} · ${powerOf(card).name}${streak}${early}`;
    }
    const gain = captureGain(state.capturedFerry, state.tricksFerry, [led, card]);
    const combos = newCombos(state.capturedFerry, state.tricksFerry, [led, card]);
    const why = led.suit === trump
      ? `loses to ${SUIT_BY_ID[trump].name} trump`
      : led.suit === "gust" ? "loses to his Gust" : "lets the trick drift";
    const feeds = combos.length ? ` · feeds Ferryman's ${combos.join(" and ")}` : "";
    const shield = state.shieldYou > 0 ? " · your Leaf shield pays +2" : "";
    return `${name} ${why} · he gains +${gain} and fires ${powerOf(led).name}${feeds}${shield}`;
  }
  const gain = captureGain(state.capturedYou, state.tricksYou, [card]);
  const combos = newCombos(state.capturedYou, state.tricksYou, [card]);
  const comboText = combos.length ? ` · completes ${combos.join(" and ")} if it holds` : "";
  return `${name} leads · +${gain} lanterns if it holds${comboText} · ${powerOf(card).name}: ${powerOf(card).badge}`;
}

function previewCard(cardId) {
  if (state.phase !== "await-you" || ui.swapMode) return;
  const card = state.handYou.find((c) => c.id === cardId);
  if (card) setPreview(previewText(card));
}

function pickCard(cardId) {
  if (state.phase !== "await-you") return;
  if (ui.swapMode) {
    swapCard(cardId);
    return;
  }
  if (ui.selectedId === cardId) {
    playYourCard(cardId);
    return;
  }
  ui.selectedId = cardId;
  const card = state.handYou.find((c) => c.id === cardId);
  ui.previewText = previewText(card);
  ui.turnNote = `${cardLabel(card)} selected. Enter or click again to play.`;
  draw();
}

function swapCard(cardId) {
  if (state.swapsLeft <= 0 || state.deck.length === 0) return;
  const index = state.handYou.findIndex((c) => c.id === cardId);
  const [discarded] = state.handYou.splice(index, 1);
  state.handYou.push(state.deck.pop());
  state.handYou = sortHand(state.handYou);
  state.swapsLeft -= 1;
  ui.swapMode = false;
  ui.selectedId = null;
  ui.previewText = "";
  ui.turnNote = `Swapped away the ${cardLabel(discarded)}. ${state.swapsLeft} swaps left.`;
  sounds.swap();
  draw();
}

function playYourCard(cardId) {
  const index = state.handYou.findIndex((c) => c.id === cardId);
  if (index < 0 || state.phase !== "await-you") return;
  const [card] = state.handYou.splice(index, 1);
  state.playedYou = card;
  ui.selectedId = null;
  ui.previewText = "";
  ui.swapMode = false;
  if (card.suit === "gust") sounds.gust(); else sounds.playCard();
  if (state.leader === "you") {
    state.phase = "await-ferry";
    ui.turnNote = `You lead the ${cardLabel(card)}. The Ferryman considers.`;
    draw();
    later(ferrymanResponds, 750);
  } else {
    state.phase = "resolving";
    draw();
    later(resolveTrick, 650);
  }
}

function ferrymanResponds() {
  const { card } = chooseFerrymanCard(state, state.playedYou);
  state.handFerry = state.handFerry.filter((c) => c.id !== card.id);
  state.playedFerry = card;
  state.phase = "resolving";
  if (card.suit === "gust") sounds.gust(); else sounds.ferryCard();
  ui.turnNote = `The Ferryman answers with the ${cardLabel(card)}.`;
  draw();
  later(resolveTrick, 800);
}

function ferrymanLeads() {
  const { card, intent } = chooseFerrymanCard(state, null);
  state.handFerry = state.handFerry.filter((c) => c.id !== card.id);
  state.playedFerry = card;
  state.phase = "await-you";
  if (card.suit === "gust") sounds.gust(); else sounds.ferryCard();
  ui.turnNote = `The Ferryman leads the ${cardLabel(card)} (${intent.label.replace("intent: ", "")}). Beat it or let it drift.`;
  draw();
}

function resolveTrick() {
  const trump = trumpSuitFor(state);
  const leadCard = state.leader === "you" ? state.playedYou : state.playedFerry;
  const followCard = state.leader === "you" ? state.playedFerry : state.playedYou;
  const { winner, reason } = decideTrick(leadCard, followCard, trump);
  const winnerSide = winner === "leader" ? state.leader : other(state.leader);
  const captured = winnerSide === "you" ? state.capturedYou : state.capturedFerry;
  const tricksWon = winnerSide === "you" ? state.tricksYou : state.tricksFerry;
  const combos = newCombos(captured, tricksWon, [state.playedYou, state.playedFerry]);
  const gain = captureGain(captured, tricksWon, [state.playedYou, state.playedFerry]);

  ui.trickWinner = winnerSide;
  if (winnerSide === "you") {
    sounds.trickWon();
    ui.turnNote = `You take the trick: ${reason}. +${gain} lanterns.`;
  } else {
    sounds.trickLost();
    ui.turnNote = `The Ferryman takes the trick: ${reason}. +${gain} lanterns.`;
  }
  const winningCard = winnerSide === "you" ? state.playedYou : state.playedFerry;
  if (combos.length > 0) {
    showBanner(`${winnerSide === "you" ? "Your" : "His"} combo: ${combos.join(" · ")}`);
    sounds.combo();
    lanternBurst(document.getElementById("burst-layer"), winnerSide === "you" ? 58 : 42, 16);
  } else {
    showBanner(`${powerOf(winningCard).name}! ${winnerSide === "you" ? "Trick yours" : "Trick his"} +1`);
    sounds.power();
    lanternBurst(document.getElementById("burst-layer"), winnerSide === "you" ? 58 : 42, 9);
  }
  draw();
  later(() => collectTrick(winnerSide, winningCard), 1250);
}

function collectTrick(winnerSide, winningCard) {
  const pile = winnerSide === "you" ? state.capturedYou : state.capturedFerry;
  pile.push(state.playedYou, state.playedFerry);
  if (winnerSide === "you") state.tricksYou += 1; else state.tricksFerry += 1;
  state.playedYou = null;
  state.playedFerry = null;
  ui.trickWinner = null;
  state.trick += 1;
  state.leader = winnerSide;

  // The winning suit fires, a banked shield may pay the loser, and a
  // third straight win lights the streak surge. All three land in the
  // river log so the table explains every lantern that moved.
  const fired = fireSuitPower(state, winnerSide, winningCard, {
    drawCard(side) {
      if (state.deck.length === 0) return null;
      const card = state.deck.pop();
      if (side === "you") state.handYou = sortHand([...state.handYou, card]);
      else state.handFerry = sortHand([...state.handFerry, card]);
      return card;
    },
    rotateTrump() {
      state.trumpShift = (state.trumpShift + 1) % 4;
      return SUIT_BY_ID[trumpSuitFor(state)].name;
    },
  });
  pushLog(fired.lines);
  pushLog([spendShieldOnLoss(state, other(winnerSide)), noteStreak(state, winnerSide)]);

  const youTotal = totalOf("you");
  const ferryTotal = totalOf("ferry");
  if (!state.surge && (youTotal >= SURGE_SCORE || ferryTotal >= SURGE_SCORE)) {
    state.surge = true;
    pushLog(["Lantern surge lit: trump turns every trick."]);
    showBanner("Lantern surge! Trump turns every trick");
    sounds.surge();
    lanternBurst(document.getElementById("burst-layer"), 50, 22);
  }
  const finished =
    youTotal >= TARGET_SCORE || ferryTotal >= TARGET_SCORE ||
    state.trick > TRICKS_PER_MATCH || state.handYou.length === 0;
  if (finished) {
    // No draw after the last trick: the final table keeps the spent hands.
    endMatch(youTotal, ferryTotal);
    return;
  }
  // Both draw while the deck lasts, so early hands stay full of choices.
  if (state.deck.length > 0) state.handYou = sortHand([...state.handYou, state.deck.pop()]);
  if (state.deck.length > 0) state.handFerry = sortHand([...state.handFerry, state.deck.pop()]);
  ferrymanSpendsSwap();
  if (state.leader === "ferry") {
    state.phase = "await-ferry";
    ui.turnNote = "The Ferryman leads the next trick.";
    draw();
    later(ferrymanLeads, 800);
  } else {
    state.phase = "await-you";
    ui.turnNote = "Your lead. Pick a card.";
    draw();
  }
}

function other(side) {
  return side === "you" ? "ferry" : "you";
}

/**
 * A Kite swap the Ferryman banked is spent at once on his weakest card,
 * openly, so his hand visibly improves and the log says why.
 */
function ferrymanSpendsSwap() {
  if ((state.ferrySwaps ?? 0) <= 0 || state.deck.length === 0 || state.handFerry.length === 0) return;
  const weakest = [...state.handFerry]
    .filter((card) => card.suit !== "gust")
    .sort((a, b) => a.value - b.value)[0];
  if (!weakest || weakest.value > 3) return;
  state.ferrySwaps -= 1;
  state.handFerry = sortHand([
    ...state.handFerry.filter((card) => card.id !== weakest.id),
    state.deck.pop(),
  ]);
  pushLog([`Ferryman spends his Kite swap, discarding the ${cardLabel(weakest)}.`]);
}

function endMatch(youTotal, ferryTotal) {
  state.phase = "over";
  draw();
  const won = youTotal > ferryTotal;
  const tied = youTotal === ferryTotal;
  if (won) sounds.win(); else sounds.lose();
  const winnerTotal = Math.max(youTotal, ferryTotal);
  showOverlay({
    mood: tied ? "title" : won ? "win" : "lose",
    title: tied ? "The river decides" : won ? "You win the river" : "The Ferryman wins",
    body: tied
      ? `Dead level at ${youTotal} lanterns each. The Ferryman bows and poles you home.`
      : won
        ? `Your lanterns outshine his ${youTotal} to ${ferryTotal}. The far bank cheers.`
        : `His lanterns outshine yours ${ferryTotal} to ${youTotal}. He rows you home and offers a rematch.`,
    chips: [
      `You <b>${youTotal}</b> lanterns`,
      `Ferryman <b>${ferryTotal}</b> lanterns`,
      `tricks <b>${state.tricksYou} to ${state.tricksFerry}</b>`,
      `powers <b>${state.bonusYou} to ${state.bonusFerry}</b>`,
    ],
    note: tied
      ? "Most lanterns after trick 9 wins. Tonight, neither side has more."
      : winnerTotal >= TARGET_SCORE
        ? `${winnerTotal} lanterns reaches 21, so the match ends early.`
        : "Most lanterns after trick 9 wins.",
    button: "Play another match (R)",
  });
}

/* Screenshot states: three different real table states the maker renders
   for the dossier, reached with ?shot=table, ?shot=title, ?shot=win or
   ?shot=lose. Each one accounts for all 38 cards (36 suit cards plus both
   Gusts) across hands, captured piles, deck and swapped-away discards, and
   each score is whatever scoreCaptured computes from its pile, never typed
   in. Cover is a live decision, not a finished trick: trick 8 of 9, 15 to
   14, the Ferryman has led the Fish trump, your Gust is already in his
   pile, one swap remains, and the selected 8 of Fish carries the same
   computed preview any hover would show. Win ends 21 to 18 with your Gust
   unspent; lose ends 15 to 23 with every swap spent and his Gust still in
   hand. Final hands hold five cards because nobody draws after trick 9. */
function shotState(kind) {
  const cards = (list) => list.map(([suit, value]) => makeCard(suit, value));
  state = freshState(seededRandom(7));
  ui = freshUi();
  if (kind === "title") {
    showTitle();
    return;
  }
  if (kind === "win") {
    state.trick = 9;
    state.leader = "you";
    state.capturedYou = cards([["fish", 9], ["moon", 2], ["kite", 4], ["moon", 9], ["kite", 2], ["leaf", 3], ["fish", 2], ["fish", 8], ["kite", 9], ["kite", 3]]);
    state.capturedFerry = [gustCard("ferry"), ...cards([["leaf", 1], ["kite", 1], ["fish", 3], ["fish", 4], ["fish", 5], ["kite", 8], ["kite", 5]])];
    state.tricksYou = 5;
    state.tricksFerry = 4;
    state.handYou = sortHand([gustCard("you"), ...cards([["leaf", 5], ["moon", 8], ["leaf", 2], ["fish", 6]])]);
    state.handFerry = sortHand(cards([["moon", 5], ["moon", 7], ["leaf", 7], ["leaf", 6], ["moon", 4]]));
    state.deck = cards([["fish", 7], ["moon", 6], ["fish", 1], ["leaf", 9], ["leaf", 4], ["moon", 3], ["moon", 1], ["kite", 6]]);
    state.swapsLeft = 1;
    state.surge = true;
    state.streakYou = 3;
    state.log = [
      "You: Fish draw, a fresh card joins the hand.",
      "Your streak of 3: lantern surge +2.",
      "Lantern surge lit: trump turns every trick.",
    ];
    state.bonusYou = 2;
  } else if (kind === "lose") {
    state.trick = 9;
    state.leader = "ferry";
    state.capturedYou = cards([["leaf", 5], ["moon", 7], ["moon", 3], ["leaf", 9], ["fish", 2], ["leaf", 2], ["fish", 1], ["leaf", 1]]);
    state.capturedFerry = [...cards([["fish", 6], ["kite", 5], ["fish", 9], ["kite", 1], ["moon", 8], ["kite", 9], ["kite", 4], ["fish", 4], ["leaf", 7]]), gustCard("you")];
    state.tricksYou = 4;
    state.tricksFerry = 5;
    state.handYou = sortHand(cards([["kite", 6], ["leaf", 8], ["fish", 8], ["leaf", 6], ["moon", 1]]));
    state.handFerry = sortHand([gustCard("ferry"), ...cards([["leaf", 3], ["leaf", 4], ["fish", 7], ["moon", 2]])]);
    state.deck = cards([["moon", 5], ["kite", 7], ["kite", 8], ["fish", 5], ["moon", 6], ["kite", 3], ["moon", 9]]);
    state.swapsLeft = 0;
    state.surge = true;
    state.streakFerry = 2;
    state.shieldFerry = 1;
    state.bonusFerry = 2;
    state.log = [
      "Ferryman: Leaf shield banked.",
      "His Leaf shield holds: +2 lanterns.",
      "Lantern surge lit: trump turns every trick.",
    ];
  } else {
    state.trick = 8;
    state.leader = "ferry";
    state.phase = "await-you";
    state.capturedYou = cards([["fish", 4], ["fish", 5], ["kite", 9], ["kite", 3], ["kite", 5], ["leaf", 8], ["kite", 8], ["leaf", 5]]);
    state.capturedFerry = [gustCard("you"), ...cards([["fish", 2], ["fish", 1], ["moon", 1], ["moon", 2], ["fish", 3]])];
    state.tricksYou = 4;
    state.tricksFerry = 3;
    state.handYou = sortHand(cards([["fish", 8], ["leaf", 1], ["kite", 2], ["leaf", 7], ["leaf", 6], ["moon", 6]]));
    state.handFerry = sortHand([gustCard("ferry"), ...cards([["moon", 7], ["kite", 1], ["moon", 3], ["moon", 4]])]);
    state.deck = cards([["fish", 9], ["kite", 6], ["leaf", 2], ["fish", 7], ["leaf", 9], ["leaf", 4], ["moon", 5], ["kite", 7], ["moon", 8], ["kite", 4]]);
    state.swapsLeft = 1;
    state.ferrySwaps = 1;
    state.shieldYou = 1;
    state.streakYou = 2;
    state.log = [
      "You: Leaf shield banked.",
      "Ferryman: Kite swap banked.",
      "You: Fish draw, a fresh card joins the hand.",
    ];
    state.playedFerry = makeCard("fish", 6);
    ui.selectedId = "fish-8";
    ui.previewText = previewText(makeCard("fish", 8));
    ui.turnNote = "Trick 8, 15 to 14. Trump led, Gust still his, your streak x2. Your move.";
    draw();
    return;
  }
  ui.turnNote = "The last lantern is lit.";
  draw();
  endMatch(totalOf("you"), totalOf("ferry"));
}

/* Fireflies over the river: one canvas, a few dozen drifting lights. */
function startFireflies() {
  const canvas = document.getElementById("fireflies");
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flies = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 173) % 1280,
    y: 60 + ((i * 97) % 560),
    phase: i * 0.7,
    speed: 0.12 + (i % 5) * 0.03,
  }));
  function frame(time) {
    ctx.clearRect(0, 0, 1280, 720);
    for (const fly of flies) {
      const x = fly.x + Math.sin(time * 0.0004 + fly.phase) * 26;
      const y = fly.y + Math.cos(time * 0.0003 + fly.phase) * 14;
      const glow = 0.35 + 0.3 * Math.sin(time * 0.0016 + fly.phase * 2);
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 205, 110, ${glow.toFixed(3)})`;
      ctx.fill();
    }
    if (!reduced) window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}

function bindControls() {
  document.getElementById("btn-start").addEventListener("click", () => startMatch());
  document.getElementById("btn-restart").addEventListener("click", () => startMatch());
  document.getElementById("btn-play").addEventListener("click", () => {
    if (ui.selectedId) playYourCard(ui.selectedId);
  });
  document.getElementById("btn-swap").addEventListener("click", toggleSwap);
  document.getElementById("btn-sound").addEventListener("click", toggleSound);
  bindKeyboard({
    pickIndex(index) {
      const card = state.handYou[index];
      if (card) pickCard(card.id);
    },
    confirm() {
      if (state.phase === "title" || state.phase === "over") startMatch();
      else if (ui.selectedId) playYourCard(ui.selectedId);
    },
    toggleSwap,
    restart: () => startMatch(),
    toggleSound,
    cancel() {
      ui.swapMode = false;
      ui.selectedId = null;
      ui.previewText = "";
      draw();
    },
  });
}

function toggleSwap() {
  if (state.phase !== "await-you" || state.swapsLeft <= 0) return;
  ui.swapMode = !ui.swapMode;
  if (ui.swapMode) ui.previewText = "";
  ui.turnNote = ui.swapMode
    ? "Swap mode: pick a card to discard and draw a fresh one."
    : "Swap cancelled. Pick a card to play.";
  draw();
}

function toggleSound() {
  setSoundEnabled(!soundEnabled());
  const button = document.getElementById("btn-sound");
  button.textContent = soundEnabled() ? "Sound on (M)" : "Sound off (M)";
  button.setAttribute("aria-pressed", String(soundEnabled()));
}

const shot = new URLSearchParams(window.location.search).get("shot");
bindControls();
startFireflies();
if (shot) shotState(shot);
else showTitle();
