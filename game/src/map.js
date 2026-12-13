// The flooded tower: 8 floors of branching rooms. Floor 8 is the boss.
// Node kinds: battle, elite, rest, shop, event, boss. Edges only ever go
// one floor up, so every path is a real route decision.

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle', hint: 'Fight for gold and a card' },
  elite:  { icon: '☠', label: 'Elite', hint: 'Hard fight, wins a relic' },
  rest:   { icon: '♨', label: 'Rest', hint: 'Heal, or upgrade a card' },
  shop:   { icon: '◈', label: 'Shop', hint: 'Buy cards, relics, removal' },
  event:  { icon: '?', label: 'Strange Tide', hint: 'A choice with a price' },
  boss:   { icon: '♜', label: 'The Hollow Keeper', hint: 'End the run — or be ended' },
};

export function generateMap(rng) {
  const floors = [];
  const width = [3, 3, 4, 3, 4, 3, 3, 1];
  for (let f = 0; f < 8; f++) {
    const row = [];
    for (let i = 0; i < width[f]; i++) {
      let kind = 'battle';
      if (f === 7) kind = 'boss';
      else if (f === 6) kind = i === 1 ? 'rest' : (rng() < 0.5 ? 'elite' : 'battle');
      else if (f === 0) kind = 'battle';
      else {
        const r = rng();
        kind = r < 0.52 ? 'battle' : r < 0.66 ? 'event' : r < 0.78 ? 'elite' : r < 0.9 ? 'shop' : 'rest';
      }
      row.push({ id: `${f}-${i}`, floor: f, col: i, kind, next: [], done: false });
    }
    floors.push(row);
  }
  // Guarantee one shop and one rest in the middle floors.
  floors[3][1].kind = 'shop';
  floors[4][2].kind = 'rest';
  for (let f = 0; f < 7; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const targets = new Set();
      const frac = cur.length === 1 ? 0.5 : node.col / (cur.length - 1);
      const centre = Math.round(frac * (nxt.length - 1));
      targets.add(centre);
      if (rng() < 0.55 && centre > 0) targets.add(centre - 1);
      if (rng() < 0.55 && centre < nxt.length - 1) targets.add(centre + 1);
      node.next = [...targets].sort((a, b) => a - b).map((c) => nxt[c].id);
    }
    // Every node above must be reachable from somewhere.
    for (const up of nxt) {
      if (!cur.some((n) => n.next.includes(up.id))) {
        const nearest = cur[Math.min(cur.length - 1, Math.round((up.col / Math.max(1, nxt.length - 1)) * (cur.length - 1)))];
        nearest.next.push(up.id);
      }
    }
  }
  return floors;
}

export function nodeById(floors, id) {
  for (const row of floors) for (const n of row) if (n.id === id) return n;
  return null;
}

/** Node positions in a 100x100 box, boss at the top. */
export function nodePos(node, floors) {
  const row = floors[node.floor];
  const x = row.length === 1 ? 50 : 14 + (node.col / (row.length - 1)) * 72;
  const y = 92 - node.floor * 12.2;
  return { x, y };
}
