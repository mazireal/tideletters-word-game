// Rendering: board, HUD, found words, floating scores and end screens.
import { SHORES } from "./words.js";
import { SIZE, isFlooded, currentWord, streakMultiplier, castsUntilFlood, accuracy } from "./engine.js";

const $ = (id) => document.getElementById(id);

export function renderAll(game, onPick) {
  renderHud(game);
  renderBoard(game, onPick);
  renderSide(game);
  renderEnd(game);
}

function renderHud(game) {
  const shore = SHORES[game.shoreIndex];
  $("shore-name").textContent = `Shore ${game.shoreIndex + 1} · ${shore.name}`;
  $("shore-dots").innerHTML = SHORES.map((_, i) =>
    `<span class="${i < game.shoreIndex ? "done" : i === game.shoreIndex ? "now" : ""}"></span>`).join("");
  $("score-value").textContent = game.score;
  $("target-value").textContent = shore.target;
  $("score-fill").style.width = `${Math.min(100, (game.score / shore.target) * 100)}%`;
  $("casts-value").textContent = game.castsLeft;
  const mult = streakMultiplier(game);
  $("streak-value").textContent = `×${mult}`;
  $("streak-sub").textContent = game.streak ? `${game.streak} good casts chained` : "chain good words";
  const until = castsUntilFlood(game);
  $("tide-value").textContent = game.floodedRows ? `${game.floodedRows} row${game.floodedRows > 1 ? "s" : ""} flooded` : "calm";
  $("tide-sub").textContent = game.over ? "the crossing is decided" : `next flood in ${until} cast${until > 1 ? "s" : ""}`;
  $("tide-fill").style.width = `${(game.floodedRows / (SIZE - 1)) * 100}%`;
}

function renderBoard(game, onPick) {
  const board = $("board");
  board.innerHTML = "";
  game.shore.grid.forEach((letter, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.setAttribute("role", "gridcell");
    const order = game.path.indexOf(index);
    if (isFlooded(game, index)) {
      tile.classList.add("flooded");
      tile.textContent = "";
      tile.disabled = true;
    } else {
      tile.textContent = letter.toUpperCase();
      if (game.shore.goldens.has(index)) tile.classList.add("golden");
      if (order >= 0) {
        tile.classList.add("picked");
        const badge = document.createElement("span");
        badge.className = "order";
        badge.textContent = order + 1;
        tile.appendChild(badge);
      }
      tile.addEventListener("click", () => onPick(index));
    }
    board.appendChild(tile);
  });
}

function renderSide(game) {
  const word = currentWord(game);
  $("current-word").textContent = word ? word.toUpperCase() : "—";
  $("word-meta").textContent = word
    ? `${word.length} letters${word.length >= 3 ? " · ready to cast" : " · need 3+"}`
    : "click neighbouring shells to trace a word";
  const msg = $("message");
  msg.textContent = game.message;
  msg.className = game.messageKind;
  $("found-count").textContent = game.found.length ? `(${game.found.length})` : "";
  $("found-list").innerHTML = game.found
    .map((f) => `<li>${f.word.toUpperCase()} <b>+${f.gained}</b></li>`)
    .join("");
}

export function floatScore(text, good = true) {
  const layer = $("float-layer");
  const el = document.createElement("div");
  el.className = "float-score";
  el.textContent = text;
  el.style.left = `${38 + Math.random() * 24}%`;
  el.style.top = "38%";
  if (!good) el.style.color = "#ffb3a3";
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

export function shakeBoard() {
  document.querySelectorAll(".tile.picked").forEach((t) => t.classList.add("shake"));
}

function renderEnd(game) {
  const panel = $("end-screen");
  if (!game.over) { panel.hidden = true; return; }
  panel.hidden = false;
  const shore = SHORES[game.shoreIndex];
  const lastShore = game.shoreIndex === SHORES.length - 1;
  $("end-title").textContent = game.won
    ? (lastShore ? "Crossing complete — every shore cleared" : `Shore cleared · ${shore.name}`)
    : `The tide wins · ${shore.name}`;
  $("end-text").textContent = game.won
    ? `You reached ${game.score} of ${shore.target} with ${game.castsLeft} casts to spare.`
    : `You scored ${game.score} of ${shore.target}. The letters slipped under the water.`;
  $("stat-grid").innerHTML = [
    [game.score, "shore score"],
    [game.stats.valid, "words netted"],
    [(game.stats.longest || "—").toUpperCase(), "longest word"],
    [`${accuracy(game)}%`, "cast accuracy"],
    [game.campaignScore, "crossing total"],
    [game.castsLeft, "casts to spare"],
  ].map(([v, label]) => `<div><b>${v}</b><span>${label}</span></div>`).join("");
  $("breakdown").innerHTML = `<table>
    <tr><td>Word points</td><td>${game.stats.base}</td></tr>
    <tr><td>Streak bonuses</td><td>+${game.stats.streakBonus}</td></tr>
    <tr><td>Golden-shell bonuses</td><td>+${game.stats.shellBonus}</td></tr>
    <tr><td><b>Shore total</b></td><td><b>${game.score}</b></td></tr>
  </table>`;
  $("end-tip").textContent = game.won
    ? (lastShore ? "Every shore is yours. Play again for a higher crossing total." : "Next shore: a higher target and a faster tide.")
    : "What went wrong: long words and golden shells pay the most — chain two good casts to light the ×2 streak before the first flood.";
  $("end-btn").textContent = game.won && !lastShore ? "Next shore" : "Play again";
}
