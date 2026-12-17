// Proves things about a beach: the smallest wall that keeps the teddy dry,
// and, when there is none within the budget, a certificate that anyone can
// check: so many separate ways in that need a block each.
//
// The search: any wall that holds must put a block on every way in that is
// short enough to reach the teddy. So take the shortest way in, and branch
// on each of its buildable cells, deepening one block at a time. Two things
// keep it small: a lower bound (ways in that share no buildable cell each
// need their own block) and a memo of walls already tried.

import { flood, neighbours, passable, SEA, buildable } from './water.js';

// A way in for the water, within the reach, avoiding blocked cells.
function shortestWay(beach, blocked, reach) {
  const n = beach.w * beach.h;
  const dist = new Int16Array(n).fill(-1);
  const from = new Int16Array(n).fill(-1);
  const queue = [];
  for (let i = 0; i < n; i++) if (beach.kind[i] === SEA) { dist[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    if (i === beach.teddy) break;
    if (dist[i] >= reach) continue;
    for (const j of neighbours(beach, i)) {
      if (dist[j] !== -1 || blocked[j] || !passable(beach.kind[j])) continue;
      dist[j] = dist[i] + 1;
      from[j] = i;
      queue.push(j);
    }
  }
  if (dist[beach.teddy] === -1) return null;
  const way = [];
  for (let i = beach.teddy; i !== -1; i = from[i]) way.unshift(i);
  return way;
}

// Ways in that share no buildable cell, found greedily. Each needs its own
// block, so their number is a lower bound on any wall. Infinity if a way in
// has no buildable cell at all: nothing can hold it.
export function separateWays(beach, blocks, reach) {
  const blocked = new Uint8Array(beach.w * beach.h);
  for (const b of blocks) blocked[b] = 1;
  const ways = [];
  for (;;) {
    const way = shortestWay(beach, blocked, reach);
    if (!way) return ways;
    const cells = way.filter((i) => buildable(beach, i));
    if (!cells.length) return Object.assign(ways, { unholdable: true });
    for (const i of cells) blocked[i] = 1;
    ways.push(way);
  }
}

const lowerBound = (beach, blocks, reach) => {
  const ways = separateWays(beach, blocks, reach);
  return ways.unholdable ? Infinity : ways.length;
};

// The smallest wall, up to maxBlocks. Returns { min, wall } with the cells of
// one smallest wall, or { min: Infinity } if none of maxBlocks or fewer holds.
export function smallestWall(beach, reach, maxBlocks = 12) {
  const tried = new Map(); // sorted wall -> blocks left when it failed
  let nodes = 0;
  const search = (wall, left) => {
    nodes++;
    const blocked = new Uint8Array(beach.w * beach.h);
    for (const b of wall) blocked[b] = 1;
    const way = shortestWay(beach, blocked, reach);
    if (!way) return wall;
    if (left === 0) return null;
    const key = [...wall].sort((a, b) => a - b).join(',');
    if ((tried.get(key) ?? -1) >= left) return null;
    if (lowerBound(beach, wall, reach) > left) { tried.set(key, left); return null; }
    for (const i of way) {
      if (!buildable(beach, i)) continue;
      const found = search([...wall, i], left - 1);
      if (found) return found;
    }
    tried.set(key, left);
    return null;
  };
  for (let k = 0; k <= maxBlocks; k++) {
    const wall = search([], k);
    if (wall) return { min: k, wall: wall.sort((a, b) => a - b), nodes };
  }
  return { min: Infinity, wall: null, nodes };
}

// Does this wall hold? The game's own check, for tests and bots.
export const holds = (beach, wall, reach) => flood(beach, wall, reach).held;

// Every wall of up to k blocks that holds and has no spare block (take any
// one away and it fails), up to a cap. The same branching finds all of
// them: while a wall doesn't hold, the shortest way in must cross one of
// its blocks. It is how the tests and the lab say how many answers a beach
// has, and how many of them are a near miss.
export function minimalWalls(beach, reach, k, cap = 20000) {
  const found = new Map();
  const seen = new Set();
  const search = (wall, left) => {
    if (found.size >= cap) return;
    const key = [...wall].sort((a, b) => a - b).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    const blocked = new Uint8Array(beach.w * beach.h);
    for (const b of wall) blocked[b] = 1;
    const way = shortestWay(beach, blocked, reach);
    if (!way) {
      if (wall.every((_, j) => !holds(beach, wall.filter((__, m) => m !== j), reach))) found.set(key, wall.slice().sort((a, b) => a - b));
      return;
    }
    if (left === 0 || lowerBound(beach, wall, reach) > left) return;
    for (const i of way) if (buildable(beach, i)) search([...wall, i], left - 1);
  };
  search([], k);
  return [...found.values()];
}
