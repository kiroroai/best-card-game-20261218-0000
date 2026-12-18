# Nine Lanterns

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/kiroroai/best-card-game-20261218-0000/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/kiroroai/best-card-game-20261218-0000/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A trick-taking card duel on a festival river, built for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000)
([competition page](https://make.fun/c/best-card-game-20261218-0000)).

You face The Ferryman over nine tricks. Four suits (Moon, Kite, Fish, Leaf,
each a shape and a colour) run 1 to 9, plus one wild Gust per side. The
leader's suit is the suit to beat, but the lit lantern suit is trump and it
rotates every three tricks. Winning a trick captures both cards, and
captured cards light lanterns as pairs (+2), trios of a suit (+3) and runs
of three (+4), with one card scoring in several combos at once. Reaching 21
lanterns wins early; otherwise the higher score after trick nine wins.
Hovering, focusing or selecting a card previews its real consequence,
computed from the live piles: whether it wins the trick, the lanterns it
gains, and the combo it completes, or the combo it feeds the Ferryman.

The Ferryman's hand is face up and his intent badge ("hunting a Fish trio",
"saving trump") is honest: it is the same logic his card choice uses, so you
can bait what he protects and starve what he hunts. Sometimes the winning
move is to let a trick drift so its cards never reach his pile. You also get
three discard-and-draw swaps per match.

## Play

Open `game/index.html` in desktop Chrome. No build step, no network.
Mouse, or keys 1 to 6 to pick a card, Enter to play, D to swap, R to
restart, M for sound.

## Layout

- `game/` the static game, one job per file under `game/src/`
  (`deck.js`, `trick-rules.js`, `lantern-score.js`, `ferryman-ai.js`,
  `card-art.js`, `render-table.js`, `input.js`, `audio.js`, `main.js`)
- `screenshots/` renders of the game: table, title, win, loss
- `main.ts` hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. All names, art and sounds are original; sounds are synthesized
with WebAudio, suit glyphs are inline SVG.
