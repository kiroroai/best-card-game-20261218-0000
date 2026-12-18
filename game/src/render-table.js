// render-table.js: drawing the whole table from match state, nothing else.
// The festival river scene sits behind everything, The Ferryman stands at
// his boat with a face that follows the match, hands stay face up (his
// too), and scores, streaks, shields and the river log are set large
// enough to read in a shrunk screenshot.

import { SUIT_BY_ID } from "./deck.js";
import { cardElement, miniCardElement, suitGlyph } from "./card-art.js";
import { ferrymanIntent } from "./ferryman-ai.js";
import { scoreCaptured } from "./lantern-score.js";
import { ferrymanSvg, risingLanterns, riverSceneSvg } from "./river-scene.js";
import { TRICKS_PER_MATCH, trumpSuitFor } from "./trick-rules.js";

const $ = (id) => document.getElementById(id);
let sceneDrawn = false;
let lastMood = "";

export function renderTable(state, ui) {
  if (!sceneDrawn) {
    $("scene").innerHTML = riverSceneSvg();
    sceneDrawn = true;
  }
  const trump = trumpSuitFor(state);
  const youScore = scoreCaptured(state.capturedYou, state.tricksYou, state.bonusYou ?? 0);
  const ferryScore = scoreCaptured(state.capturedFerry, state.tricksFerry, state.bonusFerry ?? 0);

  $("score-you-num").textContent = youScore.total;
  $("score-ferry-num").textContent = ferryScore.total;
  $("score-you-sub").textContent = "lanterns lit";
  $("score-ferry-sub").textContent = "lanterns lit";
  $("extras-you").innerHTML = extrasHtml(state.streakYou ?? 0, state.shieldYou ?? 0);
  $("extras-ferry").innerHTML = extrasHtml(state.streakFerry ?? 0, state.shieldFerry ?? 0);
  $("trump-name").textContent = SUIT_BY_ID[trump].name;
  $("trump-glyph").innerHTML = suitGlyph(trump);
  $("surge-flag").hidden = !state.surge;
  document.getElementById("stage").classList.toggle("surge", Boolean(state.surge));
  const tricksLeftInBlock = 3 - ((Math.min(state.trick, TRICKS_PER_MATCH) - 1) % 3);
  $("trump-note").textContent = state.surge
    ? "surge: turns every trick"
    : tricksLeftInBlock === 1
      ? "rotates after this trick"
      : `lit for ${tricksLeftInBlock} more tricks`;
  $("trick-counter").textContent = `Trick ${Math.min(state.trick, TRICKS_PER_MATCH)} of ${TRICKS_PER_MATCH}`;
  $("intent-badge").textContent = ferrymanIntent(state).label;
  $("deck-count").textContent = `deck ${state.deck.length}`;

  const mood = ferrymanMood(state, youScore.total, ferryScore.total);
  if (mood !== lastMood) {
    $("ferryman-portrait").innerHTML = ferrymanSvg(mood);
    lastMood = mood;
  }
  $("ferryman-mood").textContent = moodLine(mood, state);

  renderHand($("opponent-hand"), state.handFerry, trump, {});
  renderHand($("player-hand"), state.handYou, trump, {
    interactive: true,
    selectedId: ui.selectedId,
    swapMode: ui.swapMode,
    justDealt: ui.justDealt,
    onPick: ui.onPickCard,
    onPreview: ui.onPreviewCard,
  });
  renderPile($("pile-you"), state.capturedYou, "Your captured cards");
  renderPile($("pile-ferry"), state.capturedFerry, "Ferryman captured cards");
  renderSlot($("slot-you"), state.playedYou, trump, "You play", "from-bottom");
  renderSlot($("slot-ferry"), state.playedFerry, trump, "Ferryman plays", "from-top");
  $("slot-you").classList.toggle("winner", ui.trickWinner === "you");
  $("slot-ferry").classList.toggle("winner", ui.trickWinner === "ferry");
  $("turn-note").textContent = ui.turnNote;
  setPreview(ui.previewText ?? "");
  renderBreakdown(youScore, ferryScore);
  renderLog(state.log ?? []);
  renderControls(state, ui);
}

/** Streak lanterns and Leaf shields beside each score, as lit pips. */
function extrasHtml(streak, shields) {
  const pips = [1, 2, 3]
    .map((n) => `<span class="streak-pip${streak % 3 >= n || (streak > 0 && streak % 3 === 0) ? " lit" : ""}"></span>`)
    .join("");
  const shield = shields > 0 ? `<span class="shield-tag">Leaf shield x${shields}</span>` : "";
  const streakTag = streak >= 2 ? `<span class="streak-tag">streak x${streak}</span>` : "";
  return `<span class="streak-pips" title="Three straight trick wins light a +2 surge">${pips}</span>${streakTag}${shield}`;
}

/** His face follows the match: hunting, winning, losing or calm. */
function ferrymanMood(state, youTotal, ferryTotal) {
  if (state.phase === "over") return ferryTotal > youTotal ? "winning" : "losing";
  const intent = ferrymanIntent(state);
  if (intent.id === "strike" || intent.id === "streak" || intent.id === "surge") return "hunting";
  if (ferryTotal - youTotal >= 5) return "winning";
  if (youTotal - ferryTotal >= 5) return "losing";
  if (intent.id === "trio" || intent.id === "pair" || intent.id === "shielded-hunt") return "hunting";
  return "calm";
}

function moodLine(mood, state) {
  if (state.surge) return "The surge is lit. Trump turns every trick now.";
  if (mood === "hunting") return "He is hunting. Starve the combo he wants.";
  if (mood === "winning") return "He is grinning. His lanterns lead.";
  if (mood === "losing") return "He poles slower. Your lanterns lead.";
  return "His hand is face up. His intent never lies.";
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
    if (options.justDealt) {
      el.classList.add("dealt");
      el.style.animationDelay = `${index * 70}ms`;
    }
    if (options.interactive) {
      el.addEventListener("click", () => options.onPick(card.id));
      // Hover and keyboard focus both read the consequence before spending.
      if (options.onPreview) {
        el.addEventListener("mouseenter", () => options.onPreview(card.id));
        el.addEventListener("focus", () => options.onPreview(card.id));
      }
    }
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
    ["Powers and streaks", youScore.breakdown.powers, ferryScore.breakdown.powers],
  ];
  $("breakdown-rows").innerHTML =
    `<div class="row"><span></span><span>You · Ferry</span></div>` +
    rows.map(([name, you, ferry]) => `<div class="row"><span>${name}</span><b>${you} · ${ferry}</b></div>`).join("");
}

/** The river log: the last three powers, shields and surges that fired. */
function renderLog(log) {
  const list = $("effect-log");
  const lines = log.slice(-3);
  list.innerHTML = lines.length
    ? lines.map((line) => `<li>${line}</li>`).join("")
    : `<li class="log-empty">Win a trick and the winning suit fires its power here.</li>`;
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

/** The computed consequence line above the turn note; empty hides it. */
export function setPreview(text) {
  const note = $("preview-note");
  note.textContent = text;
  note.hidden = !text;
}

export function showBanner(text) {
  const banner = $("combo-banner");
  banner.textContent = text;
  banner.classList.add("show");
  window.setTimeout(() => banner.classList.remove("show"), 3400);
}

export function showOverlay({ mood = "title", title, body, chips, note = "", button }) {
  const overlay = $("overlay");
  overlay.dataset.mood = mood;
  $("overlay-title").textContent = title;
  $("overlay-body").textContent = body;
  $("overlay-detail").innerHTML = chips
    .map((chip) => `<span class="chip">${chip}</span>`)
    .join("");
  const noteEl = $("overlay-note");
  noteEl.textContent = note;
  noteEl.hidden = !note;
  $("btn-start").textContent = button;
  // Every screen keeps the Ferryman in frame: welcoming on the title,
  // bowing under rising lanterns on a win, holding his lantern high and
  // grinning over a dim river on a loss.
  $("overlay-ferry").innerHTML = ferrymanSvg(
    mood === "win" ? "losing" : mood === "lose" ? "winning" : "calm",
  );
  const fan = $("overlay-fan");
  fan.innerHTML = "";
  if (mood === "title") {
    const sample = [
      { id: "moon-9", suit: "moon", value: 9 },
      { id: "kite-7", suit: "kite", value: 7 },
      { id: "fish-8", suit: "fish", value: 8 },
      { id: "leaf-6", suit: "leaf", value: 6 },
      { id: "gust-sample", suit: "gust", value: 10 },
    ];
    sample.forEach((card, index) => {
      const el = cardElement(card, { trump: card.suit === "moon" });
      el.style.setProperty("--fan-angle", `${(index - 2) * 11}deg`);
      el.style.setProperty("--fan-lift", `${Math.abs(index - 2) * 7}px`);
      fan.appendChild(el);
    });
  }
  risingLanterns($("rising-layer"), mood === "win" ? 20 : mood === "title" ? 10 : 0);
  overlay.hidden = false;
}

export function hideOverlay() {
  $("overlay").hidden = true;
}
