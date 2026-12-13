// Enemies of the flooded tower. Each has a move pattern; the intent shown
// above its head is always the move it will actually make, so the player
// can plan block, Weak and kills around it. Art is original inline SVG.

export const ENEMIES = {
  crab: {
    name: 'Cistern Crab', hp: 28, hue: 12, scale: 1,
    moves: [
      { type: 'attack', dmg: 7, label: 'Snap' },
      { type: 'defend', block: 8, label: 'Shell Up' },
      { type: 'attack', dmg: 11, label: 'Crush' },
    ],
  },
  eel: {
    name: 'Lantern Eel', hp: 24, hue: 55, scale: 1,
    moves: [
      { type: 'attack', dmg: 5, hits: 2, label: 'Spark Bite' },
      { type: 'buff', glow: 2, label: 'Charge' },
      { type: 'attack', dmg: 9, label: 'Arc Lunge' },
    ],
  },
  gull: {
    name: 'Bilge Gull', hp: 20, hue: 200, scale: 0.92,
    moves: [
      { type: 'attack', dmg: 6, label: 'Peck' },
      { type: 'debuff', weak: 1, label: 'Shriek' },
      { type: 'attack', dmg: 8, label: 'Dive' },
    ],
  },
  brute: {
    name: 'Barnacle Brute', hp: 52, hue: 140, scale: 1.18,
    moves: [
      { type: 'attack', dmg: 12, label: 'Slam' },
      { type: 'defend', block: 12, label: 'Encrust' },
      { type: 'attack', dmg: 16, label: 'Tidal Slam' },
      { type: 'buff', glow: 3, label: 'Swell' },
    ],
  },
  wraith: {
    name: 'Fog Wraith', hp: 36, hue: 265, scale: 1.05,
    moves: [
      { type: 'debuff', weak: 2, label: 'Chill' },
      { type: 'attack', dmg: 10, label: 'Cold Grasp' },
      { type: 'attack', dmg: 6, hits: 2, label: 'Twin Chill' },
    ],
  },
  keeper: {
    name: 'The Hollow Keeper', hp: 130, hue: 45, scale: 1.22, boss: true,
    moves: [
      { type: 'attack', dmg: 14, label: 'Extinguish' },
      { type: 'debuff', weak: 2, label: 'Douse' },
      { type: 'attack', dmg: 8, hits: 3, label: 'Three Wicks' },
      { type: 'buff', glow: 3, label: 'Relight' },
      { type: 'attack', dmg: 22, label: 'Final Bell' },
    ],
  },
};

export const ENCOUNTERS = {
  1: [['crab'], ['gull', 'gull'], ['eel']],
  2: [['crab', 'gull'], ['eel', 'eel'], ['wraith']],
  3: [['brute'], ['crab', 'eel'], ['wraith', 'gull']],
  4: [['brute', 'gull'], ['wraith', 'eel'], ['crab', 'crab']],
  5: [['brute', 'eel'], ['wraith', 'wraith'], ['brute']],
  6: [['brute', 'wraith'], ['eel', 'eel', 'gull']],
  7: [['brute', 'brute'], ['wraith', 'brute']],
};
export const ELITES = [['brute', 'eel'], ['wraith', 'wraith'], ['brute', 'gull', 'gull']];

export function makeEnemy(id, floor, rng) {
  const base = ENEMIES[id];
  const hp = base.boss ? base.hp : Math.round(base.hp * (1 + Math.max(0, floor - 1) * 0.07) + rng() * 6);
  return {
    id, name: base.name, hue: base.hue, scale: base.scale, boss: !!base.boss,
    hp, maxHp: hp, block: 0, soaked: 0, weak: 0, glow: 0,
    moves: base.moves, moveIdx: Math.floor(rng() * base.moves.length),
    flash: 0, dead: false,
  };
}

export function intentOf(enemy) {
  const m = enemy.moves[enemy.moveIdx % enemy.moves.length];
  if (m.type === 'attack') {
    const per = Math.max(1, Math.round((m.dmg + enemy.glow) * (enemy.weak > 0 ? 0.75 : 1)));
    return { ...m, per, icon: '⚔', label: `${m.label} ${per}${m.hits ? `×${m.hits}` : ''}` };
  }
  if (m.type === 'defend') return { ...m, icon: '🛡', label: `${m.label} +${m.block}` };
  if (m.type === 'buff') return { ...m, icon: '▲', label: `${m.label} +${m.glow} Glow` };
  return { ...m, icon: '▼', label: `${m.label} Weak ${m.weak}` };
}

/** Original creature portraits, drawn as layered SVG shapes per species. */
export function enemyArt(enemy) {
  const h = enemy.hue;
  const body = `hsl(${h} 55% 42%)`, dark = `hsl(${h} 60% 26%)`, light = `hsl(${h} 80% 68%)`;
  const eye = `<circle cx="42" cy="46" r="4" fill="#fff"/><circle cx="58" cy="46" r="4" fill="#fff"/><circle cx="42" cy="47" r="2" fill="#122"/><circle cx="58" cy="47" r="2" fill="#122"/>`;
  const arts = {
    crab: `<ellipse cx="50" cy="62" rx="30" ry="20" fill="${body}"/><path d="M22 50 Q4 34 14 20 Q30 26 30 44Z" fill="${dark}"/><path d="M78 50 Q96 34 86 20 Q70 26 70 44Z" fill="${dark}"/><path d="M28 78 L14 90 M40 82 L34 94 M72 78 L86 90 M60 82 L66 94" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>${eye}<path d="M40 64 Q50 70 60 64" stroke="#122" fill="none" stroke-width="3"/>`,
    eel: `<path d="M18 84 Q14 44 44 30 Q78 16 84 44 Q88 66 66 66 Q50 66 52 52" fill="none" stroke="${body}" stroke-width="15" stroke-linecap="round"/><circle cx="84" cy="42" r="13" fill="${light}"/><circle cx="88" cy="40" r="3" fill="#122"/><path d="M30 70 l-12 8 M38 52 l-14 2" stroke="${light}" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="22" r="6" fill="#ffe9a3"/><path d="M60 28 L70 38" stroke="${dark}" stroke-width="3"/>`,
    gull: `<ellipse cx="50" cy="60" rx="24" ry="20" fill="#dfe9ee"/><path d="M30 54 Q6 40 8 22 Q28 30 38 46Z" fill="${body}"/><path d="M70 54 Q94 40 92 22 Q72 30 62 46Z" fill="${body}"/><circle cx="50" cy="38" r="15" fill="#f4f8fa"/><path d="M62 40 L80 46 L62 52Z" fill="#f2a541"/><circle cx="54" cy="36" r="3" fill="#122"/><path d="M42 80 v10 M58 80 v10" stroke="#f2a541" stroke-width="4"/>`,
    brute: `<path d="M24 92 L28 44 Q30 20 50 18 Q70 20 72 44 L76 92Z" fill="${body}"/><circle cx="36" cy="34" r="8" fill="${light}"/><circle cx="62" cy="28" r="6" fill="${light}"/><circle cx="66" cy="52" r="7" fill="${dark}"/><circle cx="34" cy="60" r="6" fill="${dark}"/>${eye}<path d="M38 66 h24" stroke="#122" stroke-width="4"/><path d="M26 52 L8 70 M74 52 L92 70" stroke="${dark}" stroke-width="11" stroke-linecap="round"/>`,
    wraith: `<path d="M50 10 Q76 22 74 52 L78 90 L64 78 L52 92 L40 78 L26 90 L28 50 Q26 22 50 10Z" fill="${body}" opacity="0.92"/><circle cx="40" cy="44" r="5" fill="#cfe8ff"/><circle cx="60" cy="44" r="5" fill="#cfe8ff"/><ellipse cx="50" cy="62" rx="6" ry="9" fill="${dark}"/><path d="M30 30 Q50 18 70 30" stroke="${light}" fill="none" stroke-width="4"/>`,
    keeper: `<path d="M32 94 L36 40 L64 40 L68 94Z" fill="${dark}"/><path d="M28 40 h44 l-6-14 h-32Z" fill="${body}"/><rect x="40" y="44" width="20" height="24" rx="4" fill="#ffdf8e"/><circle cx="50" cy="56" r="7" fill="#fff3c4"/><path d="M36 52 L14 72 M64 52 L86 72" stroke="${dark}" stroke-width="10" stroke-linecap="round"/><path d="M50 12 v-6 M38 16 l-5-5 M62 16 l5-5" stroke="#ffe9a3" stroke-width="4" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="creature" aria-hidden="true">${arts[enemy.id] || arts.crab}</svg>`;
}
