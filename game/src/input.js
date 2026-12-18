// input.js: keyboard control for the whole match, mouse lives on the cards.
// 1 to 7 select a card in hand, Enter plays the selection (or starts from
// the title), D arms swap mode, R restarts, M toggles sound, Escape disarms.

export function bindKeyboard(handlers) {
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (/^[1-7]$/.test(key)) {
      handlers.pickIndex(Number(key) - 1);
    } else if (key === "enter" || key === " ") {
      event.preventDefault();
      handlers.confirm();
    } else if (key === "d") {
      handlers.toggleSwap();
    } else if (key === "r") {
      handlers.restart();
    } else if (key === "m") {
      handlers.toggleSound();
    } else if (key === "escape") {
      handlers.cancel();
    }
  });
}
