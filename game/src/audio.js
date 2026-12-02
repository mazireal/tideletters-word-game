// Tiny WebAudio shore sounds: shell clicks, net chimes, tide wash.
let ctx = null;

function audioContext() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.12) {
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

export function playPick(step) {
  tone(420 + step * 45, 0, 0.09, "triangle", 0.08);
}

export function playCastGood(streak) {
  tone(523, 0, 0.12, "sine", 0.12);
  tone(659, 0.07, 0.12, "sine", 0.12);
  tone(784 + Math.min(streak, 4) * 40, 0.14, 0.18, "sine", 0.13);
}

export function playCastBad() {
  tone(160, 0, 0.16, "sawtooth", 0.06);
  tone(120, 0.08, 0.2, "sawtooth", 0.05);
}

export function playFlood() {
  const ac = audioContext();
  if (!ac) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 700;
  const amp = ac.createGain();
  amp.gain.value = 0.1;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export function playWin() {
  [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.22, "triangle", 0.12));
}

export function playLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.11, 0.24, "triangle", 0.1));
}
