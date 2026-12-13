# The Drowned Lantern — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/choirunconslet-boop/best-roguelike-deckbuilder-game-20261212-1600-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/choirunconslet-boop/best-roguelike-deckbuilder-game-20261212-1600-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder that plays offline in a desktop
browser from its own static files — an entry for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

You are the last tide-keeper climbing a flooded tower. The lamp went dark,
and something on the eighth floor is wearing the keeper's coat.

## The run

- **Map of rooms** — 8 floors of branching routes: battles ⚔, elites ☠
  (they drop relics), rest landings ♨ (heal or upgrade a card), the Gull
  Market ◈ (buy cards/relics, remove cards), strange tides ? (choices with
  a price), and the Hollow Keeper ♜ at the top. Every run's tower differs.
- **Card combat** — 3 Energy, a 5-card hand, draw/discard/exhaust piles.
  Enemies telegraph their exact intent (attack numbers, block, buffs, Weak)
  so every turn is a planning puzzle. **Soaked** foes take +50% damage,
  **Glow** is strength, **Weak** blunts attacks, **Thorns** reflect.
- **Deck building** — draft 1 of 3 cards after every win (24-card pool:
  attacks, skills, powers, a curse), upgrade at rest sites, prune at the
  shop, and stack 8 different relics into a build.
- **Win or sink** — kill the Keeper to relight the lamp; die and the tower
  keeps your deck. Score, run stats, and a fresh tower every run.

## Controls

Click a card to play it (click an enemy first to aim), click glowing map
rooms to climb. Keys: **1–9** play cards, **E**/Space end turn, **D** view
deck, Esc close. Sound is synthesised live with WebAudio — no audio files,
no network requests.

## Play / build

Open `game/index.html` in desktop Chrome, or `node serve.ts` and visit
http://localhost:8080. `node main.ts` (Node 22) hands the game in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json`.
