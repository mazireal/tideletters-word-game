// Tideletters engine: shore generation, tracing rules, scoring and tide.
import { DICTIONARY, PLANTABLE, FILLER, SHORES } from "./words.js";

export const SIZE = 5;
export const BASE_POINTS = { 3: 10, 4: 20, 5: 35, 6: 55, 7: 80, 8: 110 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function neighboursOf(index) {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) out.push(r * SIZE + c);
    }
  }
  return out;
}

function plantWord(grid, word, rng) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const start = Math.floor(rng() * SIZE * SIZE);
    const path = [start];
    const used = new Set([start]);
    let ok = true;
    for (let i = 1; i < word.length; i++) {
      const options = neighboursOf(path[path.length - 1]).filter(
        (n) => !used.has(n) && (grid[n] === "" || grid[n] === word[i])
      );
      if (!options.length) { ok = false; break; }
      const pick = options[Math.floor(rng() * options.length)];
      path.push(pick); used.add(pick);
    }
    if (!ok) continue;
    if (grid[start] !== "" && grid[start] !== word[0]) continue;
    path.forEach((cell, i) => { grid[cell] = word[i]; });
    return true;
  }
  return false;
}

export function generateShore(seed, shoreIndex) {
  const rng = mulberry32(seed * 7919 + shoreIndex * 104729 + 17);
  const grid = Array(SIZE * SIZE).fill("");
  const planted = [];
  let guard = 0;
  while (planted.length < 5 && guard++ < 40) {
    const word = PLANTABLE[Math.floor(rng() * PLANTABLE.length)];
    if (planted.includes(word)) continue;
    if (plantWord(grid, word, rng)) planted.push(word);
  }
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) grid[i] = FILLER[Math.floor(Math.pow(rng(), 1.6) * FILLER.length)];
  }
  const goldens = new Set();
  while (goldens.size < SHORES[shoreIndex].goldens) {
    goldens.add(Math.floor(rng() * SIZE * (SIZE - 1)));
  }
  return { grid, planted, goldens };
}

export function createGame(seed = 1) {
  return {
    seed,
    shoreIndex: 0,
    score: 0,
    campaignScore: 0,
    castsLeft: SHORES[0].casts,
    castsUsed: 0,
    streak: 0,
    floodedRows: 0,
    path: [],
    found: [],
    foundSet: new Set(),
    stats: { base: 0, streakBonus: 0, shellBonus: 0, valid: 0, misses: 0, longest: "" },
    shore: generateShore(seed, 0),
    over: false,
    won: false,
    message: "Trace a word of 3+ letters, then cast your net.",
    messageKind: "",
  };
}

export function startShore(game, shoreIndex) {
  game.shoreIndex = shoreIndex;
  game.score = 0;
  game.castsLeft = SHORES[shoreIndex].casts;
  game.castsUsed = 0;
  game.streak = 0;
  game.floodedRows = 0;
  game.path = [];
  game.found = [];
  game.foundSet = new Set();
  game.stats = { base: 0, streakBonus: 0, shellBonus: 0, valid: 0, misses: 0, longest: "" };
  game.shore = generateShore(game.seed, shoreIndex);
  game.over = false;
  game.won = false;
  game.message = `Shore ${shoreIndex + 1} · ${SHORES[shoreIndex].name}: reach ${SHORES[shoreIndex].target} before your casts run out.`;
  game.messageKind = "";
  return game;
}

export function isFlooded(game, index) {
  const row = Math.floor(index / SIZE);
  return row >= SIZE - game.floodedRows;
}

export function canPick(game, index) {
  if (game.over || isFlooded(game, index)) return false;
  if (game.path.includes(index)) return false;
  if (!game.path.length) return true;
  return neighboursOf(game.path[game.path.length - 1]).includes(index);
}

export function pickTile(game, index) {
  if (!canPick(game, index)) return false;
  game.path.push(index);
  return true;
}

export function undoPick(game) {
  game.path.pop();
}

export function clearPath(game) {
  game.path = [];
}

export function currentWord(game) {
  return game.path.map((i) => game.shore.grid[i]).join("");
}

export function streakMultiplier(game) {
  if (game.streak >= 4) return 3;
  if (game.streak >= 2) return 2;
  return 1;
}

export function castsUntilFlood(game) {
  const every = SHORES[game.shoreIndex].floodEvery;
  return every - (game.castsUsed % every);
}

function finishShore(game) {
  game.over = true;
  game.won = game.score >= SHORES[game.shoreIndex].target;
  game.campaignScore += game.score;
}

export function castNet(game) {
  const word = currentWord(game);
  if (game.over) return { ok: false, reason: "over" };
  if (word.length < 3) {
    game.message = "Too short — trace at least 3 shells.";
    game.messageKind = "bad";
    return { ok: false, reason: "short" };
  }
  game.castsLeft -= 1;
  game.castsUsed += 1;
  let result;
  if (!DICTIONARY.has(word)) {
    game.streak = 0;
    game.stats.misses += 1;
    game.message = `“${word.toUpperCase()}” is not in the shore dictionary. Streak lost.`;
    game.messageKind = "bad";
    result = { ok: false, reason: "unknown", word };
  } else if (game.foundSet.has(word)) {
    game.streak = 0;
    game.stats.misses += 1;
    game.message = `“${word.toUpperCase()}” is already netted. Streak lost.`;
    game.messageKind = "bad";
    result = { ok: false, reason: "repeat", word };
  } else {
    const base = BASE_POINTS[Math.min(word.length, 8)] ?? 110;
    const mult = streakMultiplier(game);
    const streakBonus = base * (mult - 1);
    const usesGolden = game.path.some((i) => game.shore.goldens.has(i));
    const shellBonus = usesGolden ? Math.round(base * mult * 0.5) : 0;
    const gained = base + streakBonus + shellBonus;
    game.score += gained;
    game.streak += 1;
    game.stats.base += base;
    game.stats.streakBonus += streakBonus;
    game.stats.shellBonus += shellBonus;
    game.stats.valid += 1;
    if (word.length > game.stats.longest.length) game.stats.longest = word;
    game.found.unshift({ word, gained });
    game.foundSet.add(word);
    game.message = `Netted “${word.toUpperCase()}” +${gained}${usesGolden ? " (golden shell!)" : ""}${mult > 1 ? ` · streak ×${mult}` : ""}`;
    game.messageKind = "good";
    result = { ok: true, word, gained, usesGolden, mult };
  }
  game.path = [];
  const every = SHORES[game.shoreIndex].floodEvery;
  if (game.castsUsed % every === 0 && game.floodedRows < SIZE - 1) {
    game.floodedRows += 1;
    game.message += " The tide floods a row!";
  }
  if (game.score >= SHORES[game.shoreIndex].target) finishShore(game);
  else if (game.castsLeft <= 0) finishShore(game);
  return result;
}

export function accuracy(game) {
  const total = game.stats.valid + game.stats.misses;
  return total ? Math.round((game.stats.valid / total) * 100) : 100;
}
