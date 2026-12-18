// render-table.js: drawing the whole table from match state, nothing else.
// Hands stay face up (his too), scores and the lit lantern are set large,
// and captured piles show every card so combo hunting is visible at a glance.

import { SUIT_BY_ID } from "./deck.js";
import { cardElement, miniCardElement, suitGlyph } from "./card-art.js";
import { ferrymanIntent } from "./ferryman-ai.js";
import { scoreCaptured } from "./lantern-score.js";
import { TARGET_SCORE, TRICKS_PER_MATCH, trumpForTrick } from "./trick-rules.js";

const $ = (id) => document.getElementById(id);

export function renderTable(state, ui) {
  const trump = trumpForTrick(Math.min(state.trick, TRICKS_PER_MATCH));
  const youScore = scoreCaptured(state.capturedYou, state.tricksYou);
  const ferryScore = scoreCaptured(state.capturedFerry, state.tricksFerry);

  $("score-you-num").textContent = youScore.total;
  $("score-ferry-num").textContent = ferryScore.total;
  $("score-you-sub").textContent = `of ${TARGET_SCORE} lanterns`;
  $("score-ferry-sub").textContent = `of ${TARGET_SCORE} lanterns`;
  $("trump-name").textContent = SUIT_BY_ID[trump].name;
  $("trump-glyph").innerHTML = suitGlyph(trump);
  const tricksLeftInBlock = 3 - ((Math.min(state.trick, TRICKS_PER_MATCH) - 1) % 3);
  $("trump-note").textContent =
    tricksLeftInBlock === 1 ? "rotates after this trick" : `lit for ${tricksLeftInBlock} more tricks`;
  $("trick-counter").textContent = `Trick ${Math.min(state.trick, TRICKS_PER_MATCH)} of ${TRICKS_PER_MATCH}`;
  $("intent-badge").textContent = ferrymanIntent(state).label;
  $("deck-count").textContent = `deck ${state.deck.length}`;

  renderHand($("opponent-hand"), state.handFerry, trump, {});
  renderHand($("player-hand"), state.handYou, trump, {
    interactive: true,
    selectedId: ui.selectedId,
    swapMode: ui.swapMode,
    onPick: ui.onPickCard,
  });
  renderPile($("pile-you"), state.capturedYou, "Your captured cards");
  renderPile($("pile-ferry"), state.capturedFerry, "Ferryman captured cards");
  renderSlot($("slot-you"), state.playedYou, trump, "You play", "from-bottom");
  renderSlot($("slot-ferry"), state.playedFerry, trump, "Ferryman plays", "from-top");
  $("slot-you").classList.toggle("winner", ui.trickWinner === "you");
  $("slot-ferry").classList.toggle("winner", ui.trickWinner === "ferry");
  $("turn-note").textContent = ui.turnNote;
  renderBreakdown(youScore, ferryScore);
  renderControls(state, ui);
}

function renderHand(container, hand, trump, options) {
  container.innerHTML = "";
  container.classList.toggle("swap-mode", Boolean(options.swapMode));
  hand.forEach((card, index) => {
    const el = cardElement(card, {
      interactive: options.interactive,
      trump: card.suit === trump,
      keyHint: options.interactive ? String(index + 1) : null,
    });
    if (options.selectedId === card.id) el.classList.add("selected");
    if (options.interactive) el.addEventListener("click", () => options.onPick(card.id));
    container.appendChild(el);
  });
}

function renderPile(container, captured, label) {
  container.innerHTML = "";
  const heading = document.createElement("span");
  heading.className = "pile-label";
  heading.textContent = `${label} (${captured.length})`;
  container.appendChild(heading);
  for (const card of captured) container.appendChild(miniCardElement(card));
}

function renderSlot(container, card, trump, label, fromClass) {
  container.innerHTML = "";
  if (!card) {
    const span = document.createElement("span");
    span.className = "slot-label";
    span.textContent = label;
    container.appendChild(span);
    return;
  }
  container.appendChild(cardElement(card, { trump: card.suit === trump, extraClass: fromClass }));
}

function renderBreakdown(youScore, ferryScore) {
  const rows = [
    ["Tricks", youScore.breakdown.tricks, ferryScore.breakdown.tricks],
    ["Pairs +2", youScore.breakdown.pairs, ferryScore.breakdown.pairs],
    ["Trios +3", youScore.breakdown.trios, ferryScore.breakdown.trios],
    ["Runs +4", youScore.breakdown.runs, ferryScore.breakdown.runs],
  ];
  $("breakdown-rows").innerHTML =
    `<div class="row"><span></span><span>You · Ferry</span></div>` +
    rows.map(([name, you, ferry]) => `<div class="row"><span>${name}</span><b>${you} · ${ferry}</b></div>`).join("");
}

function renderControls(state, ui) {
  const play = $("btn-play");
  play.disabled = !ui.canPlay;
  play.textContent = ui.swapMode ? "Pick a card to swap" : "Play card (Enter)";
  const swap = $("btn-swap");
  swap.textContent = `Swap a card (D) · ${state.swapsLeft} left`;
  swap.classList.toggle("armed", ui.swapMode);
  swap.disabled = state.swapsLeft <= 0 || !ui.canSwap;
}

export function showBanner(text) {
  const banner = $("combo-banner");
  banner.textContent = text;
  banner.classList.add("show");
  window.setTimeout(() => banner.classList.remove("show"), 3400);
}

export function showOverlay({ title, body, chips, button }) {
  $("overlay-title").textContent = title;
  $("overlay-body").textContent = body;
  $("overlay-detail").innerHTML = chips
    .map((chip) => `<span class="chip">${chip}</span>`)
    .join("");
  $("btn-start").textContent = button;
  $("overlay-lanterns").innerHTML = "<span></span><span></span><span></span>";
  $("overlay").hidden = false;
}

export function hideOverlay() {
  $("overlay").hidden = true;
}
