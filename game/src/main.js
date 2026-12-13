// The Drowned Lantern — a complete roguelike deckbuilder.
// You are the last tide-keeper climbing a flooded tower: pick a route on
// the map, fight card battles against telegraphed enemy intents, draft a
// card after every win, spend gold, rest, gamble on strange tides, gather
// relics, and relight the lamp by defeating the Hollow Keeper on floor 8.
// Mouse: click a card to play it (click an enemy first to aim), click map
// rooms. Keys: 1-9 play cards, E/Space end turn, D view deck, M map.

import { CARDS, REWARD_POOL, RELICS, cardDef, starterDeck } from './cards.js';
import { ENCOUNTERS, ELITES, makeEnemy, intentOf, enemyArt } from './enemies.js';
import { NODE_META, generateMap, nodeById, nodePos } from './map.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || (Date.now() % 100000);
function rng() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let S = null;
function newRun() {
  S = {
    screen: 'title', hp: 72, maxHp: 72, gold: 60, floor: 0,
    deck: starterDeck().map((id) => ({ id, up: false })),
    relics: [], map: generateMap(rng), at: null, reachable: null,
    combat: null, reward: null, shop: null, event: null, log: [],
    stats: { fights: 0, cards: 0, dmg: 0, turns: 0 }, overlay: null, toast: '',
  };
  S.reachable = S.map[0].map((n) => n.id);
}

function hasRelic(id) { return S.relics.includes(id); }
function log(msg) { S.log.unshift(msg); S.log = S.log.slice(0, 5); }

// ---------- combat ----------
function startCombat(kind) {
  const floor = S.floor + 1;
  let ids;
  if (kind === 'boss') ids = ['keeper'];
  else if (kind === 'elite') ids = pick(ELITES);
  else ids = pick(ENCOUNTERS[Math.min(7, floor)] || ENCOUNTERS[7]);
  const enemies = ids.map((id) => makeEnemy(id, floor, rng));
  if (hasRelic('stormGlass')) enemies.forEach((e) => { e.soaked = 1; });
  S.combat = {
    kind, enemies, target: 0, turn: 0, energy: 0, maxEnergy: 3,
    drawPile: shuffle(S.deck.map((c) => ({ ...c }))), hand: [], discard: [], exhaust: [],
    block: hasRelic('brassKey') ? 6 : 0, glow: hasRelic('oilFlask') ? 1 : 0,
    thorns: 0, beacon: false, weak: 0, busy: false, floats: [],
  };
  S.screen = 'combat';
  log(kind === 'boss' ? 'The Hollow Keeper turns its dark lamp toward you.' : `Floor ${floor}: ${enemies.map((e) => e.name).join(' + ')}`);
  startTurn();
}

function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = shuffle(c.discard); c.discard = [];
      log('Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function startTurn() {
  const c = S.combat;
  c.turn++; S.stats.turns++;
  c.block = c.turn === 1 ? c.block : 0;
  c.maxEnergy = 3 + (c.beacon ? 1 : 0);
  c.energy = c.maxEnergy;
  drawCards(5 + (c.turn === 1 && hasRelic('dryMatch') ? 1 : 0));
  sfx.draw();
  render();
}

function aliveEnemies() { return S.combat.enemies.filter((e) => !e.dead); }

function damageEnemy(e, raw) {
  const c = S.combat;
  let dmg = raw + c.glow;
  if (c.weak > 0) dmg = Math.round(dmg * 0.75);
  if (e.soaked > 0) dmg = Math.round(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = Date.now();
  S.stats.dmg += dmg;
  c.floats.push({ at: S.combat.enemies.indexOf(e), text: dmg > 0 ? `-${dmg}` : 'blocked', t: Date.now() });
  if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; log(`${e.name} sinks beneath the tide.`); }
  return dmg;
}

function playCard(handIdx) {
  const c = S.combat;
  if (!c || c.busy) return;
  const entry = c.hand[handIdx];
  if (!entry) return;
  const d = cardDef(entry);
  if (d.curse) { toast('Waterlogged cannot be played. It just drips.'); return; }
  if (d.cost > c.energy) { toast('Not enough Energy.'); return; }
  let targets = aliveEnemies();
  if (d.target === 'enemy') {
    const aimed = c.enemies[c.target];
    targets = [aimed && !aimed.dead ? aimed : targets[0]];
    if (!targets[0]) return;
  }
  c.energy -= d.cost;
  c.hand.splice(handIdx, 1);
  S.stats.cards++;
  sfx.play();
  if (d.dmg) {
    for (const e of targets) {
      for (let h = 0; h < (d.hits || 1); h++) {
        if (e.dead) break;
        damageEnemy(e, d.dmg + (d.bonusSoaked && e.soaked > 0 ? d.bonusSoaked + (d.up ? 3 : 0) : 0));
      }
      if (d.soaked && !e.dead) e.soaked += d.soaked;
      if (d.weak && !e.dead) e.weak += d.weak;
    }
    sfx.hit();
    log(`${d.name} hits ${targets.map((e) => e.name).join(', ')}.`);
  } else {
    for (const e of targets) {
      if (d.soaked) e.soaked += d.soaked;
      if (d.weak) e.weak += d.weak;
    }
    log(`Played ${d.name}.`);
  }
  if (d.block) { c.block += d.block; sfx.block(); }
  if (d.draw) drawCards(d.draw);
  if (d.energy) c.energy += d.energy;
  if (d.heal) S.hp = Math.min(S.maxHp, S.hp + d.heal);
  if (d.glow) c.glow += d.glow;
  if (d.thorns) c.thorns += d.thorns;
  if (d.beacon) c.beacon = true;
  if (d.exhaust || d.kind === 'power') c.exhaust.push(entry); else c.discard.push(entry);
  if (aliveEnemies().length === 0) return winCombat();
  render();
}

function endTurn() {
  const c = S.combat;
  if (!c || c.busy) return;
  c.busy = true;
  c.discard.push(...c.hand); c.hand = [];
  sfx.turn(); render();
  let delay = 350;
  for (const e of aliveEnemies()) {
    setTimeout(() => enemyAct(e), delay);
    delay += 650;
  }
  setTimeout(() => {
    if (S.hp <= 0) return gameOver(false);
    if (aliveEnemies().length === 0) return winCombat();
    for (const e of S.combat.enemies) {
      e.soaked = Math.max(0, e.soaked - 1);
      e.weak = Math.max(0, e.weak - 1);
      e.block = 0;
      e.moveIdx++;
    }
    if (c.weak > 0) c.weak--;
    c.busy = false;
    startTurn();
  }, delay + 150);
}

function enemyAct(e) {
  if (e.dead || S.hp <= 0) return;
  const c = S.combat;
  const m = intentOf(e);
  if (m.type === 'attack') {
    for (let h = 0; h < (m.hits || 1); h++) {
      const blocked = Math.min(c.block, m.per);
      c.block -= blocked;
      const through = m.per - blocked;
      S.hp -= through;
      c.floats.push({ at: -1, text: through > 0 ? `-${through}` : 'blocked', t: Date.now() });
      if (c.thorns > 0) { e.hp -= c.thorns; if (e.hp <= 0) { e.dead = true; e.hp = 0; } }
    }
    sfx.hurt();
    log(`${e.name} uses ${m.label.split(' ')[0]} on you.`);
  } else if (m.type === 'defend') { e.block += m.block; log(`${e.name} gains ${m.block} Block.`); }
  else if (m.type === 'buff') { e.glow += m.glow; log(`${e.name} grows stronger (+${m.glow} Glow).`); }
  else { c.weak += m.weak; log(`${e.name} chills you: Weak ${m.weak}.`); }
  render();
}

function winCombat() {
  const c = S.combat;
  S.stats.fights++;
  if (hasRelic('tideBell')) S.hp = Math.min(S.maxHp, S.hp + 3);
  if (c.kind === 'boss') return gameOver(true);
  let gold = c.kind === 'elite' ? 45 + Math.floor(rng() * 25) : 18 + Math.floor(rng() * 16) + S.floor * 3;
  if (hasRelic('luckyShell')) gold = Math.round(gold * 1.25);
  S.gold += gold;
  const choices = [];
  while (choices.length < 3) {
    const id = pick(REWARD_POOL);
    const rareBoost = c.kind === 'elite' ? 0.35 : 0.12;
    if (CARDS[id].rarity === 'rare' && rng() > rareBoost) continue;
    if (!choices.includes(id)) choices.push(id);
  }
  let relic = null;
  if (c.kind === 'elite') {
    const unowned = Object.keys(RELICS).filter((r) => !S.relics.includes(r));
    if (unowned.length) { relic = pick(unowned); S.relics.push(relic); if (relic === 'ironBoot') { S.maxHp += 10; S.hp += 10; } }
  }
  S.reward = { gold, choices, relic, kind: c.kind };
  S.combat = null;
  S.screen = 'reward';
  sfx.coin();
  render();
}

function gameOver(won) {
  S.screen = won ? 'victory' : 'defeat';
  S.combat = null;
  if (won) sfx.win(); else sfx.lose();
  render();
}

// ---------- map / rooms ----------
function enterNode(id) {
  const node = nodeById(S.map, id);
  if (!node || !S.reachable.includes(id)) return;
  S.at = id; S.floor = node.floor;
  node.done = true;
  S.reachable = node.next.slice();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startCombat(node.kind);
  else if (node.kind === 'shop') openShop();
  else if (node.kind === 'rest') { S.screen = 'rest'; render(); }
  else openEvent();
}

function afterRoom() { S.screen = 'map'; S.reward = null; S.shop = null; S.event = null; render(); }

function openShop() {
  const disc = hasRelic('gullFeather') ? 0.8 : 1;
  const cards = shuffle(REWARD_POOL.slice()).slice(0, 4).map((id) => ({
    id, price: Math.round((CARDS[id].rarity === 'rare' ? 130 : CARDS[id].rarity === 'uncommon' ? 85 : 50) * disc),
  }));
  const unowned = Object.keys(RELICS).filter((r) => !S.relics.includes(r));
  S.shop = { cards, relic: unowned.length ? { id: pick(unowned), price: Math.round(150 * disc) } : null, removePrice: Math.round(75 * disc), removed: false };
  S.screen = 'shop'; render();
}

const EVENTS = [
  { title: 'A Bell Under Water', text: 'A drowned bell tolls once, though nothing touches it. Its rope is dry.', choices: [
    { label: 'Ring it back (−8 HP, gain a relic)', run() { S.hp -= 8; gainRandomRelic(); return 'The tolling shakes something loose: a relic floats up.'; } },
    { label: 'Swim past (+40 gold)', run() { S.gold += 40; return 'Coins glitter in the silt. You take them and go.'; } } ] },
  { title: 'The Keeper’s Pantry', text: 'Salt pork, lamp oil, and a note: “For whoever still climbs.”', choices: [
    { label: 'Eat well (heal 18 HP)', run() { S.hp = Math.min(S.maxHp, S.hp + 18); return 'Warm food. Almost like dry land.'; } },
    { label: 'Take the oil (add Lamp Oil + Harpoon)', run() { S.deck.push({ id: 'oil', up: false }, { id: 'harpoon', up: false }); return 'Two cards join your deck.'; } } ] },
  { title: 'A Leaking Shrine', text: 'Sea-glass offerings ring a cracked shrine. The water here glows faintly.', choices: [
    { label: 'Offer 50 gold (upgrade 2 random cards)', run() { if (S.gold < 50) return 'You cannot afford the offering.'; S.gold -= 50; const c = shuffle(S.deck.filter((x) => !x.up)).slice(0, 2); c.forEach((x) => { x.up = true; }); return `The shrine mends ${c.map((x) => CARDS[x.id].name).join(' and ')}.`; } },
    { label: 'Take the glass (gain Sea-Glass Edge, add Waterlogged)', run() { S.deck.push({ id: 'glass', up: false }, { id: 'curse', up: false }); return 'Sharp, beautiful, and everything you own is now wet.'; } } ] },
];
function gainRandomRelic() {
  const unowned = Object.keys(RELICS).filter((r) => !S.relics.includes(r));
  if (!unowned.length) { S.gold += 60; return; }
  const r = pick(unowned); S.relics.push(r);
  if (r === 'ironBoot') { S.maxHp += 10; S.hp += 10; }
}
function openEvent() { S.event = { ...pick(EVENTS), result: '' }; S.screen = 'event'; render(); }

function toast(msg) { S.toast = msg; render(); setTimeout(() => { if (S.toast === msg) { S.toast = ''; render(); } }, 2200); }

// ---------- rendering ----------
const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function topBar() {
  const relics = S.relics.map((r) => `<span class="relic" title="${esc(RELICS[r].name)}: ${esc(RELICS[r].text)}">${RELICS[r].glyph}</span>`).join('');
  return `<header class="topbar">
    <div class="brand">🗼 THE DROWNED LANTERN</div>
    <div class="stats">
      <span class="hp">♥ ${S.hp}/${S.maxHp}</span>
      <span class="gold">◈ ${S.gold} gold</span>
      <span>Floor ${S.floor + 1}/8</span>
      <button data-action="deck">Deck (${S.deck.length})</button>
      <button data-action="mapview">Map</button>
      <button data-action="mute">${isMuted() ? '♪ off' : '♪ on'}</button>
    </div>
    <div class="relics">${relics}</div>
  </header>`;
}

function cardHtml(entry, opts = {}) {
  const d = cardDef(entry);
  const afford = opts.energy === undefined || d.cost <= opts.energy;
  return `<button class="card kind-${d.kind} rarity-${d.rarity} ${afford ? '' : 'unafford'} ${opts.cls || ''}"
    ${opts.action ? `data-action="${opts.action}" data-arg="${opts.arg}"` : ''} style="--hue:${d.hue}">
    <span class="cost">${d.curse ? '—' : d.cost}</span>
    <span class="card-name">${esc(d.name)}</span>
    <span class="card-art">${d.glyph}</span>
    <span class="card-kind">${d.kind}${d.target === 'all' ? ' · all enemies' : ''}</span>
    <span class="card-text">${esc(d.text)}</span>
    ${opts.key ? `<span class="card-key">${opts.key}</span>` : ''}
  </button>`;
}

function renderTitle() {
  return `<section class="title-screen">
    <div class="lighthouse">🗼</div>
    <h1>The Drowned Lantern</h1>
    <p class="tagline">A roguelike deckbuilder. The tower flooded, the lamp went dark,
    and something on the eighth floor is wearing the keeper's coat.</p>
    <div class="how">
      <div><b>⚔ Fight</b><span>Play cards with Energy. Enemies telegraph their intent — plan around it. Soaked foes take +50% damage.</span></div>
      <div><b>🃏 Build</b><span>Draft a card after every win. Rest to upgrade, shop to prune, elites drop relics.</span></div>
      <div><b>🗺 Climb</b><span>Choose your route up 8 floors of branching rooms. The Hollow Keeper waits at the top.</span></div>
    </div>
    <button class="big-btn" data-action="start">Begin the climb</button>
    <p class="keys">Click cards to play · click an enemy to aim · 1–9 play · E end turn · D deck</p>
  </section>`;
}

function renderMap() {
  const floors = S.map;
  let edges = '', nodes = '';
  for (const row of floors) for (const n of row) {
    const p = nodePos(n, floors);
    for (const to of n.next) {
      const q = nodePos(nodeById(floors, to), floors);
      const live = S.at === n.id && S.reachable.includes(to);
      edges += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="edge ${live ? 'live' : ''}"/>`;
    }
  }
  for (const row of floors) for (const n of row) {
    const p = nodePos(n, floors);
    const meta = NODE_META[n.kind];
    const state = n.done ? 'done' : S.reachable.includes(n.id) ? 'reachable' : 'locked';
    nodes += `<button class="map-node kind-${n.kind} ${state}" style="left:${p.x}%;top:${p.y}%"
      ${state === 'reachable' ? `data-action="node" data-arg="${n.id}"` : ''}
      title="${meta.label} — ${meta.hint}"><span class="node-icon">${meta.icon}</span><span class="node-label">${meta.label}</span></button>`;
  }
  return `${topBar()}<section class="map-screen">
    <h2>Choose your route up the flooded tower</h2>
    <p class="sub">Glowing rooms are reachable. Elites ☠ hold relics; rest ♨ before the Keeper ♜.</p>
    <div class="map-board"><svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${nodes}
      <div class="map-floor-labels">${floors.map((_, f) => `<span style="top:${92 - f * 12.2}%">F${f + 1}</span>`).join('')}</div>
    </div></section>`;
}

function renderCombat() {
  const c = S.combat;
  const now = Date.now();
  const floats = c.floats.filter((f) => now - f.t < 1100);
  const enemyHtml = c.enemies.map((e, i) => {
    const intent = e.dead ? null : intentOf(e);
    const pct = Math.max(0, (e.hp / e.maxHp) * 100);
    const fl = floats.filter((f) => f.at === i).map((f) => `<span class="float">${f.text}</span>`).join('');
    return `<div class="enemy ${e.dead ? 'dead' : ''} ${c.target === i && !e.dead ? 'targeted' : ''} ${now - e.flash < 300 ? 'flash' : ''}"
      data-action="target" data-arg="${i}" style="--scale:${e.scale}">
      ${intent ? `<div class="intent intent-${intent.type}">${intent.icon} ${esc(intent.label)}</div>` : '<div class="intent sunk">sunk</div>'}
      <div class="creature-wrap">${enemyArt(e)}${fl}</div>
      <div class="enemy-name">${esc(e.name)}</div>
      <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span>${e.hp}/${e.maxHp}</span></div>
      <div class="statuses">
        ${e.block ? `<span class="st block-st">🛡 ${e.block}</span>` : ''}
        ${e.soaked ? `<span class="st soaked-st">💧 Soaked ${e.soaked}</span>` : ''}
        ${e.weak ? `<span class="st weak-st">▼ Weak ${e.weak}</span>` : ''}
        ${e.glow ? `<span class="st glow-st">▲ Glow ${e.glow}</span>` : ''}
      </div>
    </div>`;
  }).join('');
  const heroFloats = floats.filter((f) => f.at === -1).map((f) => `<span class="float hero-float">${f.text}</span>`).join('');
  const pips = Array.from({ length: c.maxEnergy }, (_, i) => `<span class="pip ${i < c.energy ? 'on' : ''}">✦</span>`).join('');
  return `${topBar()}<section class="combat-screen">
    <div class="arena">
      <div class="hero">
        <div class="intent hero-intent">Turn ${c.turn}</div>
        <div class="creature-wrap hero-art">🧥<span class="hero-lamp">🏮</span>${heroFloats}</div>
        <div class="enemy-name">You, the Tide-Keeper</div>
        <div class="hpbar hero-hp"><div class="hpfill" style="width:${(S.hp / S.maxHp) * 100}%"></div><span>♥ ${S.hp}/${S.maxHp}</span></div>
        <div class="statuses">
          ${c.block ? `<span class="st block-st">🛡 Block ${c.block}</span>` : ''}
          ${c.glow ? `<span class="st glow-st">▲ Glow ${c.glow}</span>` : ''}
          ${c.thorns ? `<span class="st">✿ Thorns ${c.thorns}</span>` : ''}
          ${c.weak ? `<span class="st weak-st">▼ Weak ${c.weak}</span>` : ''}
          ${c.beacon ? `<span class="st glow-st">♜ Beacon</span>` : ''}
        </div>
      </div>
      <div class="enemies">${enemyHtml}</div>
    </div>
    <div class="combat-log">${S.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div class="hand-row">
      <div class="pile draw-pile" title="Draw pile">🂠<b>${c.drawPile.length}</b><span>draw</span></div>
      <div class="energy"><div class="energy-num">${c.energy}/${c.maxEnergy}</div><div class="pips">${pips}</div><span>ENERGY</span></div>
      <div class="hand">${c.hand.map((entry, i) => cardHtml(entry, { action: 'play', arg: i, energy: c.energy, key: i + 1 })).join('') || '<div class="empty-hand">Hand empty — end your turn.</div>'}</div>
      <div class="turn-col">
        <button class="end-turn" data-action="endturn" ${c.busy ? 'disabled' : ''}>End Turn ▸</button>
        <div class="pile discard-pile" title="Discard pile">🂡<b>${c.discard.length}</b><span>discard</span></div>
        <div class="pile exhaust-pile" title="Exhausted">✕<b>${c.exhaust.length}</b><span>exhaust</span></div>
      </div>
    </div>
  </section>`;
}

function renderReward() {
  const r = S.reward;
  return `${topBar()}<section class="panel-screen">
    <h2>${r.kind === 'elite' ? 'Elite sunk!' : 'Victory!'}</h2>
    <p class="sub">You salvage <b class="gold">◈ ${r.gold} gold</b>${r.relic ? ` and the relic <b>${RELICS[r.relic].glyph} ${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}` : ''}. Draft one card into your deck:</p>
    <div class="choice-row">${r.choices.map((id) => cardHtml({ id, up: false }, { action: 'draft', arg: id, cls: 'big-card' })).join('')}</div>
    <button class="ghost-btn" data-action="skipdraft">Skip — keep the deck lean</button>
  </section>`;
}

function renderShop() {
  const sh = S.shop;
  return `${topBar()}<section class="panel-screen">
    <h2>◈ The Gull Market</h2>
    <p class="sub">A gull in a waistcoat runs this stall. Prices are final. The gull is firm.</p>
    <div class="choice-row">${sh.cards.map((c, i) => `<div class="shop-item">${cardHtml({ id: c.id, up: false }, { action: 'buy', arg: i, cls: 'big-card' })}<div class="price ${S.gold < c.price ? 'cant' : ''}">◈ ${c.price}</div></div>`).join('')}</div>
    <div class="shop-services">
      ${sh.relic ? `<button class="service" data-action="buyrelic" ${S.gold < sh.relic.price ? 'disabled' : ''}>${RELICS[sh.relic.id].glyph} ${RELICS[sh.relic.id].name} — ${RELICS[sh.relic.id].text} · ◈ ${sh.relic.price}</button>` : ''}
      <button class="service" data-action="removecard" ${sh.removed || S.gold < sh.removePrice ? 'disabled' : ''}>✕ Remove a card from your deck · ◈ ${sh.removePrice}${sh.removed ? ' (done)' : ''}</button>
    </div>
    <button class="big-btn" data-action="leave">Leave the market</button>
  </section>`;
}

function renderRest() {
  return `${topBar()}<section class="panel-screen">
    <h2>♨ A Dry Landing</h2>
    <p class="sub">A brazier, a bench, a moment above the waterline. Choose one:</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><span class="choice-icon">♥</span><b>Rest</b><span>Heal ${Math.round(S.maxHp * 0.3)} HP (30% of max)</span></button>
      <button class="choice-card" data-action="rest-upgrade"><span class="choice-icon">⚒</span><b>Sharpen</b><span>Upgrade a card in your deck, permanently</span></button>
    </div>
  </section>`;
}

function renderEvent() {
  const ev = S.event;
  return `${topBar()}<section class="panel-screen">
    <h2>? ${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    ${ev.result ? `<p class="event-result">${esc(ev.result)}</p><button class="big-btn" data-action="leave">Climb on</button>`
      : `<div class="choice-col">${ev.choices.map((ch, i) => `<button class="choice-card wide" data-action="event" data-arg="${i}"><b>${esc(ch.label)}</b></button>`).join('')}</div>`}
  </section>`;
}

function renderEnd(won) {
  const score = S.floor * 100 + S.stats.fights * 50 + S.gold + (won ? 1000 : 0);
  return `${topBar()}<section class="panel-screen end-screen">
    <div class="end-icon">${won ? '🏮' : '🌊'}</div>
    <h2>${won ? 'The lamp is lit again' : 'The tide takes another keeper'}</h2>
    <p class="sub">${won
      ? 'The Hollow Keeper folds like a wet coat. Dawn, gulls, and a light that stays lit.'
      : `You sank on floor ${S.floor + 1}. The tower keeps your deck — build a better one.`}</p>
    <div class="run-stats">
      <div><b>${S.floor + 1}/8</b><span>floors</span></div>
      <div><b>${S.stats.fights}</b><span>fights won</span></div>
      <div><b>${S.stats.cards}</b><span>cards played</span></div>
      <div><b>${S.stats.dmg}</b><span>damage dealt</span></div>
      <div><b>${S.deck.length}</b><span>deck size</span></div>
      <div><b>${score}</b><span>score</span></div>
    </div>
    <button class="big-btn" data-action="again">New run — new tower</button>
  </section>`;
}

function renderOverlay() {
  if (!S.overlay) return '';
  if (S.overlay === 'deck' || S.overlay === 'upgrade' || S.overlay === 'remove') {
    const title = S.overlay === 'deck' ? `Your deck (${S.deck.length} cards)` : S.overlay === 'upgrade' ? 'Choose a card to upgrade' : 'Choose a card to remove';
    const action = S.overlay === 'upgrade' ? 'do-upgrade' : S.overlay === 'remove' ? 'do-remove' : null;
    const sorted = S.deck.map((c, i) => ({ c, i })).sort((a, b) => CARDS[a.c.id].cost - CARDS[b.c.id].cost || a.c.id.localeCompare(b.c.id));
    return `<div class="overlay"><div class="overlay-box"><h3>${title}</h3>
      <div class="deck-grid">${sorted.map(({ c, i }) => cardHtml(c, action && !(S.overlay === 'upgrade' && c.up) ? { action, arg: i } : {})).join('')}</div>
      <button class="ghost-btn" data-action="close-overlay">Close</button></div></div>`;
  }
  if (S.overlay === 'map') {
    return `<div class="overlay"><div class="overlay-box map-peek"><h3>The tower</h3>${renderMapBoardOnly()}
      <button class="ghost-btn" data-action="close-overlay">Close</button></div></div>`;
  }
  return '';
}
function renderMapBoardOnly() {
  const floors = S.map;
  let edges = '', nodes = '';
  for (const row of floors) for (const n of row) {
    const p = nodePos(n, floors);
    for (const to of n.next) { const q = nodePos(nodeById(floors, to), floors); edges += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="edge"/>`; }
  }
  for (const row of floors) for (const n of row) {
    const p = nodePos(n, floors);
    nodes += `<span class="map-node kind-${n.kind} ${n.done ? 'done' : ''}" style="left:${p.x}%;top:${p.y}%"><span class="node-icon">${NODE_META[n.kind].icon}</span></span>`;
  }
  return `<div class="map-board small"><svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${nodes}</div>`;
}

function render() {
  let html = '';
  if (S.screen === 'title') html = renderTitle();
  else if (S.screen === 'map') html = renderMap();
  else if (S.screen === 'combat') html = renderCombat();
  else if (S.screen === 'reward') html = renderReward();
  else if (S.screen === 'shop') html = renderShop();
  else if (S.screen === 'rest') html = renderRest();
  else if (S.screen === 'event') html = renderEvent();
  else if (S.screen === 'victory') html = renderEnd(true);
  else if (S.screen === 'defeat') html = renderEnd(false);
  app.innerHTML = html + renderOverlay() + (S.toast ? `<div class="toast">${esc(S.toast)}</div>` : '');
}

// ---------- input ----------
app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action, arg = el.dataset.arg;
  if (a === 'start' || a === 'again') { newRun(); S.screen = 'map'; render(); }
  else if (a === 'node') enterNode(arg);
  else if (a === 'play') playCard(Number(arg));
  else if (a === 'target') { if (S.combat) { S.combat.target = Number(arg); render(); } }
  else if (a === 'endturn') endTurn();
  else if (a === 'draft') { S.deck.push({ id: arg, up: false }); log(`Drafted ${CARDS[arg].name}.`); afterRoom(); }
  else if (a === 'skipdraft' || a === 'leave') afterRoom();
  else if (a === 'buy') {
    const item = S.shop.cards[Number(arg)];
    if (item && S.gold >= item.price) { S.gold -= item.price; S.deck.push({ id: item.id, up: false }); S.shop.cards.splice(Number(arg), 1); sfx.coin(); render(); }
  } else if (a === 'buyrelic') {
    if (S.shop.relic && S.gold >= S.shop.relic.price) {
      S.gold -= S.shop.relic.price; const r = S.shop.relic.id; S.relics.push(r);
      if (r === 'ironBoot') { S.maxHp += 10; S.hp += 10; }
      S.shop.relic = null; sfx.coin(); render();
    }
  } else if (a === 'removecard') { S.overlay = 'remove'; render(); }
  else if (a === 'do-remove') {
    S.deck.splice(Number(arg), 1); S.gold -= S.shop.removePrice; S.shop.removed = true; S.overlay = null; render();
  } else if (a === 'rest-heal') { S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.3)); afterRoom(); }
  else if (a === 'rest-upgrade') { S.overlay = 'upgrade'; render(); }
  else if (a === 'do-upgrade') { S.deck[Number(arg)].up = true; S.overlay = null; afterRoom(); }
  else if (a === 'event') { S.event.result = S.event.choices[Number(arg)].run(); if (S.hp <= 0) gameOver(false); else render(); }
  else if (a === 'deck') { S.overlay = 'deck'; render(); }
  else if (a === 'mapview') { if (S.screen !== 'map') { S.overlay = 'map'; render(); } }
  else if (a === 'close-overlay') { S.overlay = null; render(); }
  else if (a === 'mute') { setMuted(!isMuted()); render(); }
});

window.addEventListener('keydown', (ev) => {
  if (S.screen === 'combat' && !S.overlay) {
    if (/^[1-9]$/.test(ev.key)) playCard(Number(ev.key) - 1);
    else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); endTurn(); }
  }
  if (ev.key === 'd' || ev.key === 'D') { S.overlay = S.overlay === 'deck' ? null : 'deck'; render(); }
  if (ev.key === 'Escape') { S.overlay = null; render(); }
});

// ---------- deterministic screenshot states (?shot=...) ----------
function shotState(name) {
  newRun();
  if (name === 'title') { S.screen = 'title'; }
  else if (name === 'map') {
    S.floor = 2; S.hp = 58; S.gold = 132;
    S.deck.push({ id: 'twin', up: true }, { id: 'fog', up: false }, { id: 'bright', up: false });
    S.relics = ['brassKey', 'luckyShell'];
    S.map[0].forEach((n) => { n.done = true; });
    S.map[1][1].done = true; S.at = S.map[1][1].id;
    S.reachable = S.map[1][1].next.slice();
    S.screen = 'map';
  } else if (name === 'reward') {
    S.floor = 3; S.hp = 49; S.gold = 171; S.relics = ['oilFlask'];
    S.deck.push({ id: 'wave', up: false }, { id: 'net', up: true });
    S.reward = { gold: 68, choices: ['deluge', 'barnacle', 'glass'], relic: 'stormGlass', kind: 'elite' };
    S.screen = 'reward';
  } else if (name === 'boss') {
    S.floor = 7; S.hp = 44; S.gold = 96; S.relics = ['brassKey', 'oilFlask', 'tideBell'];
    S.deck.push({ id: 'harpoon', up: true }, { id: 'beacon', up: false }, { id: 'wave', up: false }, { id: 'shell', up: true });
    startCombat('boss');
    const c = S.combat;
    c.turn = 4; c.energy = 3; c.block = 9; c.glow = 2; c.thorns = 3; c.beacon = true; c.maxEnergy = 4; c.energy = 4;
    c.enemies[0].hp = 86; c.enemies[0].soaked = 2; c.enemies[0].moveIdx = 2;
    c.hand = [{ id: 'lighthouse', up: false }, { id: 'twin', up: true }, { id: 'fog', up: false }, { id: 'glass', up: false }, { id: 'guard', up: true }];
    c.discard = [{ id: 'jab', up: false }, { id: 'flare', up: false }, { id: 'charts', up: false }];
    S.log = ['The Hollow Keeper relights its third wick.', 'Sea-Glass Edge shatters bright against soaked brass.'];
  } else { // combat, the cover shot
    S.floor = 2; S.hp = 61; S.gold = 118; S.relics = ['brassKey', 'dryMatch'];
    S.deck.push({ id: 'twin', up: true }, { id: 'net', up: false }, { id: 'splash', up: false }, { id: 'bright', up: false });
    startCombat('battle');
    const c = S.combat;
    c.enemies = [makeEnemy('brute', 3, rng), makeEnemy('eel', 3, rng)];
    c.enemies[0].hp = 38; c.enemies[0].soaked = 2; c.enemies[0].moveIdx = 2;
    c.enemies[1].hp = 17; c.enemies[1].weak = 1; c.enemies[1].moveIdx = 0;
    c.turn = 3; c.energy = 3; c.block = 8; c.glow = 2; c.target = 0;
    c.hand = [{ id: 'glass', up: false }, { id: 'twin', up: true }, { id: 'shell', up: false }, { id: 'riptide', up: false }, { id: 'wave', up: false }];
    c.discard = [{ id: 'jab', up: false }, { id: 'guard', up: false }, { id: 'flare', up: false }, { id: 'jab', up: false }];
    S.log = ['Weighted Net drags the Brute under: Soaked + Weak.', 'Trim the Wick: your lantern burns brighter (+2 Glow).'];
  }
  render();
}

newRun();
const shot = params.get('shot');
if (shot) shotState(shot); else render();
