// Card pool for The Drowned Lantern. Every card is plain data; combat.js
// interprets the effect fields, so new cards never need new code paths.
// kind: attack | skill | power. target: enemy | all | self.
// dmg/block are base numbers; hits repeats damage; draw/energy/heal are
// immediate; soaked = target takes +50% damage; glow = +strength this fight;
// thorns reflects; exhaust removes the card for the rest of the fight.

export const CARDS = {
  jab:      { name: 'Lantern Jab',   cost: 1, kind: 'attack', target: 'enemy', dmg: 6,  glyph: '✦', hue: 38,  rarity: 'starter', text: 'Deal 6 damage.' },
  guard:    { name: 'Tide Guard',    cost: 1, kind: 'skill',  target: 'self',  block: 5, glyph: '◍', hue: 190, rarity: 'starter', text: 'Gain 5 Block.' },
  flare:    { name: 'Brine Flare',   cost: 1, kind: 'attack', target: 'enemy', dmg: 5, soaked: 2, glyph: '✧', hue: 16, rarity: 'starter', text: 'Deal 5. Apply 2 Soaked.' },
  hook:     { name: 'Gaff Hook',     cost: 1, kind: 'attack', target: 'enemy', dmg: 9, glyph: '⚓', hue: 210, rarity: 'common', text: 'Deal 9 damage.' },
  splash:   { name: 'Bucket Splash', cost: 1, kind: 'attack', target: 'all',   dmg: 5, glyph: '≋', hue: 200, rarity: 'common', text: 'Deal 5 to ALL enemies.' },
  shell:    { name: 'Shell Wall',    cost: 2, kind: 'skill',  target: 'self',  block: 12, glyph: '◎', hue: 150, rarity: 'common', text: 'Gain 12 Block.' },
  oil:      { name: 'Lamp Oil',      cost: 0, kind: 'skill',  target: 'self',  energy: 1, exhaust: true, glyph: '◆', hue: 45, rarity: 'common', text: 'Gain 1 Energy. Exhaust.' },
  charts:   { name: 'Soggy Charts',  cost: 1, kind: 'skill',  target: 'self',  draw: 2, glyph: '☰', hue: 260, rarity: 'common', text: 'Draw 2 cards.' },
  net:      { name: 'Weighted Net',  cost: 1, kind: 'skill',  target: 'enemy', soaked: 3, weak: 2, glyph: '▦', hue: 170, rarity: 'common', text: 'Apply 3 Soaked and 2 Weak.' },
  twin:     { name: 'Twin Wicks',    cost: 1, kind: 'attack', target: 'enemy', dmg: 4, hits: 2, glyph: '✦✦', hue: 32, rarity: 'common', text: 'Deal 4 damage twice.' },
  mend:     { name: 'Dry Socks',     cost: 1, kind: 'skill',  target: 'self',  heal: 4, exhaust: true, glyph: '♡', hue: 330, rarity: 'common', text: 'Heal 4 HP. Exhaust.' },
  barnacle: { name: 'Barnacle Coat', cost: 1, kind: 'power',  target: 'self',  thorns: 3, glyph: '✿', hue: 120, rarity: 'uncommon', text: 'Power: gain 3 Thorns.' },
  bright:   { name: 'Trim the Wick', cost: 1, kind: 'power',  target: 'self',  glow: 2, glyph: '☀', hue: 48, rarity: 'uncommon', text: 'Power: gain 2 Glow (strength).' },
  wave:     { name: 'Rogue Wave',    cost: 2, kind: 'attack', target: 'all',   dmg: 11, soaked: 1, glyph: '∿', hue: 205, rarity: 'uncommon', text: 'Deal 11 to ALL. Apply 1 Soaked.' },
  harpoon:  { name: 'Harpoon',       cost: 2, kind: 'attack', target: 'enemy', dmg: 18, glyph: '➶', hue: 0, rarity: 'uncommon', text: 'Deal 18 damage.' },
  fog:      { name: 'Fog Bank',      cost: 1, kind: 'skill',  target: 'self',  block: 7, draw: 1, glyph: '☁', hue: 220, rarity: 'uncommon', text: 'Gain 7 Block. Draw 1.' },
  riptide:  { name: 'Riptide',       cost: 0, kind: 'attack', target: 'enemy', dmg: 3, draw: 1, glyph: '↺', hue: 185, rarity: 'uncommon', text: 'Deal 3. Draw 1.' },
  anchor:   { name: 'Drop Anchor',   cost: 2, kind: 'attack', target: 'enemy', dmg: 14, block: 8, glyph: '⚓', hue: 230, rarity: 'uncommon', text: 'Deal 14. Gain 8 Block.' },
  beacon:   { name: 'Second Beacon', cost: 2, kind: 'power',  target: 'self',  beacon: true, glyph: '♜', hue: 52, rarity: 'rare', text: 'Power: +1 Energy each turn.' },
  deluge:   { name: 'The Deluge',    cost: 3, kind: 'attack', target: 'all',   dmg: 16, soaked: 2, glyph: '♆', hue: 195, rarity: 'rare', text: 'Deal 16 to ALL. Apply 2 Soaked.' },
  lighthouse:{ name: 'Lighthouse Beam', cost: 3, kind: 'attack', target: 'enemy', dmg: 30, exhaust: true, glyph: '☼', hue: 42, rarity: 'rare', text: 'Deal 30. Exhaust.' },
  undertow: { name: 'Undertow',      cost: 1, kind: 'skill',  target: 'enemy', weak: 3, draw: 1, glyph: '▼', hue: 240, rarity: 'rare', text: 'Apply 3 Weak. Draw 1.' },
  glass:    { name: 'Sea-Glass Edge', cost: 1, kind: 'attack', target: 'enemy', dmg: 7, bonusSoaked: 6, glyph: '◇', hue: 160, rarity: 'rare', text: 'Deal 7. +6 if target is Soaked.' },
  curse:    { name: 'Waterlogged',   cost: 0, kind: 'skill',  target: 'self',  curse: true, glyph: '☂', hue: 270, rarity: 'curse', text: 'Unplayable. Sits in your hand, dripping.' },
};

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => ['common', 'uncommon', 'rare'].includes(CARDS[id].rarity),
);

export function starterDeck() {
  return ['jab', 'jab', 'jab', 'jab', 'jab', 'guard', 'guard', 'guard', 'guard', 'flare'];
}

/** A deck entry is {id, up} — up means upgraded at a rest site. */
export function cardDef(entry) {
  const base = CARDS[entry.id];
  if (!entry.up) return { ...base, id: entry.id, up: false };
  const d = { ...base, id: entry.id, up: true, name: base.name + '+' };
  if (d.dmg) d.dmg += 3;
  if (d.block) d.block += 3;
  if (d.heal) d.heal += 3;
  if (d.draw) d.draw += 1;
  if (d.soaked) d.soaked += 1;
  if (d.glow) d.glow += 1;
  if (d.thorns) d.thorns += 2;
  if (d.cost >= 2 && !d.dmg) d.cost -= 1;
  d.text = upgradedText(d);
  return d;
}

function upgradedText(d) {
  const parts = [];
  if (d.dmg) parts.push(`Deal ${d.dmg}${d.hits ? ` ×${d.hits}` : ''}${d.target === 'all' ? ' to ALL' : ''}.`);
  if (d.bonusSoaked) parts.push(`+${d.bonusSoaked + 3} if Soaked.`);
  if (d.block) parts.push(`Gain ${d.block} Block.`);
  if (d.soaked) parts.push(`Apply ${d.soaked} Soaked.`);
  if (d.weak) parts.push(`Apply ${d.weak} Weak.`);
  if (d.draw) parts.push(`Draw ${d.draw}.`);
  if (d.energy) parts.push(`Gain ${d.energy} Energy.`);
  if (d.heal) parts.push(`Heal ${d.heal} HP.`);
  if (d.glow) parts.push(`Power: gain ${d.glow} Glow.`);
  if (d.thorns) parts.push(`Power: gain ${d.thorns} Thorns.`);
  if (d.beacon) parts.push('Power: +1 Energy each turn.');
  if (d.exhaust) parts.push('Exhaust.');
  return parts.join(' ') || d.text;
}

export const RELICS = {
  brassKey:   { name: 'Brass Key',      glyph: '⚷', text: 'Start each fight with 6 Block.' },
  oilFlask:   { name: 'Oil Flask',      glyph: '⚱', text: 'Start each fight with 1 Glow.' },
  luckyShell: { name: 'Lucky Shell',    glyph: '◍', text: '+25% gold from fights.' },
  dryMatch:   { name: 'Dry Match',      glyph: '✦', text: 'Draw 1 extra card on turn 1.' },
  ironBoot:   { name: 'Iron Boot',      glyph: '♞', text: '+10 Max HP.' },
  tideBell:   { name: 'Tide Bell',      glyph: '♪', text: 'Heal 3 HP after each fight.' },
  gullFeather:{ name: 'Gull Feather',   glyph: '❧', text: 'Shop prices are 20% cheaper.' },
  stormGlass: { name: 'Storm Glass',    glyph: '◐', text: 'Enemies start each fight Soaked 1.' },
};
