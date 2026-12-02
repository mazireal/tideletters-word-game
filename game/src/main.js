// Tideletters boot: input wiring, keyboard tracing and shore flow.
import { createGame, startShore, pickTile, undoPick, clearPath, castNet, canPick } from "./engine.js";
import { renderAll, floatScore, shakeBoard } from "./render.js";
import { playPick, playCastGood, playCastBad, playFlood, playWin, playLose } from "./audio.js";
import { stageShot } from "./shots.js";
import { SHORES } from "./words.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") ?? 7) || 7;
const game = createGame(seed);

function refresh() {
  renderAll(game, onPick);
}

function onPick(index) {
  if (pickTile(game, index)) {
    playPick(game.path.length);
    refresh();
  }
}

function onCast() {
  const floodedBefore = game.floodedRows;
  const result = castNet(game);
  if (result.ok) {
    playCastGood(game.streak);
    floatScore(`+${result.gained}`);
  } else if (result.reason === "unknown" || result.reason === "repeat") {
    playCastBad();
    shakeBoard();
    floatScore("miss", false);
  }
  if (game.floodedRows > floodedBefore) playFlood();
  if (game.over) (game.won ? playWin : playLose)();
  refresh();
}

function onEndButton() {
  if (game.won && game.shoreIndex < SHORES.length - 1) {
    startShore(game, game.shoreIndex + 1);
  } else {
    const fresh = createGame(seed + game.campaignScore + 1);
    Object.assign(game, fresh);
    startShore(game, 0);
  }
  refresh();
}

function toggleHowto(show) {
  document.getElementById("howto").hidden = !show;
}

function typeLetter(letter) {
  const grid = game.shore.grid;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === letter && canPick(game, i)) { onPick(i); return; }
  }
}

document.getElementById("cast-btn").addEventListener("click", onCast);
document.getElementById("undo-btn").addEventListener("click", () => { undoPick(game); refresh(); });
document.getElementById("clear-btn").addEventListener("click", () => { clearPath(game); refresh(); });
document.getElementById("howto-btn").addEventListener("click", () => toggleHowto(true));
document.getElementById("howto-close").addEventListener("click", () => toggleHowto(false));
document.getElementById("end-btn").addEventListener("click", onEndButton);

document.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { onCast(); return; }
  if (event.key === "Backspace") { event.preventDefault(); undoPick(game); refresh(); return; }
  if (event.key === "Escape") { clearPath(game); toggleHowto(false); refresh(); return; }
  if (/^[a-zA-Z]$/.test(event.key)) {
    if (event.key.toLowerCase() === "h" && !game.path.length) { toggleHowto(true); return; }
    typeLetter(event.key.toLowerCase());
  }
});

startShore(game, 0);
const shot = params.get("shot");
if (shot) stageShot(game, shot);
refresh();
window.__tidelettersReady = true;
