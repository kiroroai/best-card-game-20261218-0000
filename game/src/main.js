// main.js: match flow for Nine Lanterns, wiring rules, AI, table and sound.
// Nine tricks against The Ferryman. The winner of a trick captures both
// cards and leads the next; captured cards light lanterns through pairs,
// trios and runs. First to 21 lanterns, or the higher score after trick 9.

import { cardLabel, dealMatch, gustCard, makeCard, seededRandom, sortHand } from "./deck.js";
import { decideTrick, TARGET_SCORE, TRICKS_PER_MATCH, trumpForTrick } from "./trick-rules.js";
import { captureGain, newCombos, scoreCaptured } from "./lantern-score.js";
import { chooseFerrymanCard } from "./ferryman-ai.js";
import { hideOverlay, renderTable, showBanner, showOverlay } from "./render-table.js";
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
    phase: "title",
  };
}

function freshUi() {
  return {
    selectedId: null,
    swapMode: false,
    trickWinner: null,
    turnNote: "Your lead. Pick a card.",
    canPlay: false,
    canSwap: false,
    onPickCard: pickCard,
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
  hideOverlay();
  sounds.deal();
  draw();
  later(ferrymanLeads, 700);
}

function showTitle() {
  state = freshState(seededRandom(20261218));
  ui = freshUi();
  draw();
  showOverlay({
    title: "Nine Lanterns",
    body:
      "A trick-taking duel on the festival river. Beat The Ferryman's card or let the trick drift: " +
      "captured cards light lanterns as pairs, trios and runs, and one card can score in all three. " +
      "The lit lantern suit is trump and rotates every three tricks. His hand is face up and his intent badge never lies.",
    chips: ["<b>9</b> tricks", "first to <b>21</b> lanterns", "pair <b>+2</b>", "trio <b>+3</b>", "run <b>+4</b>", "one <b>Gust</b> each"],
    button: "Light the first lantern",
  });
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
  const trump = trumpForTrick(state.trick);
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
  if (combos.length > 0) {
    showBanner(`${winnerSide === "you" ? "Your" : "His"} combo: ${combos.join(" · ")}`);
    sounds.combo();
  } else {
    showBanner(winnerSide === "you" ? "Trick yours +1" : "Trick his +1");
  }
  draw();
  later(() => collectTrick(winnerSide), 1250);
}

function collectTrick(winnerSide) {
  const pile = winnerSide === "you" ? state.capturedYou : state.capturedFerry;
  pile.push(state.playedYou, state.playedFerry);
  if (winnerSide === "you") state.tricksYou += 1; else state.tricksFerry += 1;
  state.playedYou = null;
  state.playedFerry = null;
  ui.trickWinner = null;
  state.trick += 1;
  state.leader = winnerSide;
  // Both draw while the deck lasts, so early hands stay full of choices.
  if (state.deck.length > 0) state.handYou = sortHand([...state.handYou, state.deck.pop()]);
  if (state.deck.length > 0) state.handFerry = sortHand([...state.handFerry, state.deck.pop()]);

  const youTotal = scoreCaptured(state.capturedYou, state.tricksYou).total;
  const ferryTotal = scoreCaptured(state.capturedFerry, state.tricksFerry).total;
  const finished =
    youTotal >= TARGET_SCORE || ferryTotal >= TARGET_SCORE ||
    state.trick > TRICKS_PER_MATCH || state.handYou.length === 0;
  if (finished) {
    endMatch(youTotal, ferryTotal);
    return;
  }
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

function endMatch(youTotal, ferryTotal) {
  state.phase = "over";
  draw();
  const won = youTotal > ferryTotal;
  const tied = youTotal === ferryTotal;
  if (won) sounds.win(); else sounds.lose();
  showOverlay({
    title: tied ? "The river decides" : won ? "You win the river" : "The Ferryman wins",
    body: tied
      ? `Dead level at ${youTotal} lanterns each. The Ferryman bows and poles you home under nine lit lanterns.`
      : won
        ? `Your lanterns outshine his ${youTotal} to ${ferryTotal}. The festival crowd cheers from the far bank.`
        : `His lanterns outshine yours ${ferryTotal} to ${youTotal}. He rows you home anyway, and offers a rematch.`,
    chips: [
      `You <b>${youTotal}</b> lanterns`,
      `Ferryman <b>${ferryTotal}</b> lanterns`,
      `tricks <b>${state.tricksYou} to ${state.tricksFerry}</b>`,
    ],
    button: "Play another match (R)",
  });
}

/* Screenshot states: real table states the maker renders for the dossier,
   reached with ?shot=table, ?shot=title, ?shot=win or ?shot=lose. */
function shotState(kind) {
  const cards = (list) => list.map(([suit, value]) => makeCard(suit, value));
  state = freshState(seededRandom(7));
  ui = freshUi();
  if (kind === "title") {
    showTitle();
    return;
  }
  state.trick = 7;
  state.leader = "ferry";
  state.phase = "resolving";
  state.capturedYou = cards([["fish", 4], ["fish", 5], ["fish", 6], ["moon", 5], ["kite", 2], ["leaf", 9], ["moon", 2], ["leaf", 6]]);
  state.capturedFerry = cards([["leaf", 7], ["moon", 7], ["kite", 9], ["leaf", 8]]);
  state.tricksYou = 4;
  state.tricksFerry = 2;
  state.handYou = sortHand([...cards([["moon", 9], ["kite", 4], ["fish", 9], ["leaf", 1], ["kite", 7]]), gustCard("you")].slice(0, 5).concat(gustCard("you")).slice(0, 6));
  state.handFerry = sortHand([...cards([["moon", 4], ["kite", 3], ["fish", 2], ["leaf", 3], ["moon", 6]]), gustCard("ferry")]);
  state.deck = cards([["moon", 1], ["kite", 1], ["fish", 1], ["leaf", 2], ["moon", 3], ["kite", 5], ["fish", 3], ["leaf", 4], ["moon", 8], ["kite", 8], ["fish", 7], ["leaf", 5], ["moon", 6], ["kite", 6]]);
  state.playedFerry = makeCard("leaf", 6);
  state.playedYou = makeCard("fish", 8);
  ui.trickWinner = "you";
  ui.turnNote = "You take the trick: the lit lantern suit outshines the lead.";
  draw();
  showBanner("Your combo: Run +4 · Trio +3");
  if (kind === "win" || kind === "lose") {
    state.trick = 9;
    state.playedYou = null;
    state.playedFerry = null;
    ui.trickWinner = null;
    if (kind === "win") {
      state.capturedYou = [...state.capturedYou, makeCard("fish", 8), makeCard("leaf", 6)];
      state.tricksYou = 5;
      state.tricksFerry = 4;
      state.capturedFerry = [...state.capturedFerry, makeCard("kite", 3), makeCard("moon", 4)];
    } else {
      state.capturedFerry = [...state.capturedFerry, makeCard("fish", 8), makeCard("leaf", 6), makeCard("kite", 7), makeCard("moon", 9), makeCard("fish", 9), makeCard("leaf", 9)];
      state.tricksFerry = 5;
      state.tricksYou = 4;
    }
    const youTotal = scoreCaptured(state.capturedYou, state.tricksYou).total;
    const ferryTotal = scoreCaptured(state.capturedFerry, state.tricksFerry).total;
    ui.turnNote = "The last lantern is lit.";
    draw();
    endMatch(youTotal, ferryTotal);
  }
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
      draw();
    },
  });
}

function toggleSwap() {
  if (state.phase !== "await-you" || state.swapsLeft <= 0) return;
  ui.swapMode = !ui.swapMode;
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
