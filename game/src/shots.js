// Deterministic screenshot staging: fixed seeds and staged shore states.
import { SIZE, startShore } from "./engine.js";

function findPath(grid, word) {
  const used = new Set();
  function dfs(index, pos) {
    if (grid[index] !== word[pos]) return null;
    if (pos === word.length - 1) return [index];
    used.add(index);
    const row = Math.floor(index / SIZE), col = index % SIZE;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const r = row + dr, c = col + dc;
        if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) continue;
        const next = r * SIZE + c;
        if (used.has(next)) continue;
        const rest = dfs(next, pos + 1);
        if (rest) return [index, ...rest];
      }
    }
    used.delete(index);
    return null;
  }
  for (let i = 0; i < grid.length; i++) {
    const found = dfs(i, 0);
    if (found) return found;
  }
  return null;
}

function stagePlay(game) {
  startShore(game, 1);
  game.score = 215;
  game.campaignScore = 288;
  game.castsLeft = 5;
  game.castsUsed = 7;
  game.floodedRows = 1;
  game.streak = 4;
  game.stats = { base: 150, streakBonus: 45, shellBonus: 20, valid: 6, misses: 1, longest: "shore" };
  const planted = game.shore.planted;
  game.found = planted.slice(0, 4).map((word, i) => ({ word, gained: [55, 35, 20, 80][i] ?? 20 }));
  game.foundSet = new Set(game.found.map((f) => f.word));
  const traceWord = planted.find((w) => !game.foundSet.has(w)) ?? planted[0];
  const path = findPath(game.shore.grid, traceWord);
  game.path = path ? path.slice(0, Math.max(3, path.length - 1)) : [];
  game.message = "Streak ×3 lit — one more good cast keeps the multiplier burning.";
  game.messageKind = "good";
}

function stageWin(game) {
  startShore(game, 2);
  game.score = 432;
  game.campaignScore = 288 + 341 + 432;
  game.castsLeft = 3;
  game.castsUsed = 9;
  game.floodedRows = 3;
  game.streak = 5;
  game.stats = { base: 290, streakBonus: 97, shellBonus: 45, valid: 9, misses: 0, longest: "lantern" };
  game.found = [
    { word: "lantern", gained: 120 }, { word: "shore", gained: 70 },
    { word: "tide", gained: 40 }, { word: "shell", gained: 105 },
    { word: "wave", gained: 60 }, { word: "net", gained: 30 },
  ];
  game.foundSet = new Set(game.found.map((f) => f.word));
  game.over = true;
  game.won = true;
  game.message = "The last shore is yours.";
  game.messageKind = "good";
}

function stageLoss(game) {
  startShore(game, 1);
  game.score = 187;
  game.campaignScore = 288 + 187;
  game.castsLeft = 0;
  game.castsUsed = 12;
  game.floodedRows = 3;
  game.streak = 0;
  game.stats = { base: 160, streakBonus: 12, shellBonus: 15, valid: 5, misses: 7, longest: "wave" };
  game.found = [
    { word: "wave", gained: 35 }, { word: "tide", gained: 20 },
    { word: "net", gained: 10 }, { word: "shore", gained: 70 },
    { word: "sand", gained: 40 },
  ];
  game.foundSet = new Set(game.found.map((f) => f.word));
  game.over = true;
  game.won = false;
  game.message = "Out of casts — the tide keeps the shore.";
  game.messageKind = "bad";
}

export function stageShot(game, name) {
  if (name === "play") stagePlay(game);
  else if (name === "win") stageWin(game);
  else if (name === "loss") stageLoss(game);
  else if (name === "howto") {
    startShore(game, 0);
    document.getElementById("howto").hidden = false;
  }
  window.__shotReady = true;
}
