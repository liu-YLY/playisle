import { read } from "../../platform/storage/local.ts";

const effects = {
  tap: { wave: "sine", from: 380, to: 300, length: 0.045, gain: 0.036 },
  place: { wave: "triangle", from: 275, to: 145, length: 0.055, gain: 0.038 },
  hit: { wave: "triangle", from: 620, to: 340, length: 0.06, gain: 0.04 },
  clear: { wave: "sine", from: 535, to: 865, length: 0.065, gain: 0.043 },
  miss: { wave: "triangle", from: 300, to: 160, length: 0.065, gain: 0.034 },
  win: { wave: "sine", from: 510, to: 990, length: 0.17, gain: 0.05 },
  loss: { wave: "triangle", from: 400, to: 120, length: 0.15, gain: 0.047 },
  draw: { wave: "sine", from: 460, to: 460, length: 0.11, gain: 0.035 },
} as const;

let audio: AudioContext | undefined;
let stopPlaying: (() => void) | undefined;
let nextToneAt = 0;

export function stopTone() {
  stopPlaying?.();
  nextToneAt = 0;
}

function quiet() {
  return document.hidden || read("muted", false);
}

function context() {
  if (audio || !window.AudioContext) return audio;
  try {
    audio = new window.AudioContext();
  } catch {
    return;
  }
  audio.onstatechange = () => {
    if (audio?.state !== "running") stopTone();
  };
  return audio;
}

// Arcade and cascade feedback may run after the input handler has returned.
function wakeAudio(event: Event) {
  if (!event.isTrusted || audio?.state === "running" || quiet()) return;
  const ready = context();
  if (ready?.state === "suspended" || ready?.state === "interrupted")
    void ready.resume().catch(() => {});
}

document.addEventListener("keydown", wakeAudio, true);
document.addEventListener("pointerup", wakeAudio, true);
document.addEventListener("click", wakeAudio, true);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopTone();
});
window.addEventListener("pagehide", stopTone);

export function tone(effect: keyof typeof effects = "tap", combo = 1) {
  if (quiet()) {
    stopTone();
    return;
  }
  const ready = context();
  // A suspended context can resume much later, so do not enqueue sources.
  if (ready?.state !== "running") return;
  const now = ready.currentTime;
  const result = effect === "win" || effect === "loss" || effect === "draw";
  if (!result && now < nextToneAt) return;
  stopPlaying?.();

  const { wave, from, to, length, gain } = effects[effect];
  const pitch = effect === "clear" ? 2 ** (Math.min(combo - 1, 4) / 6) : 1;
  const note = ready.createOscillator();
  const envelope = ready.createGain();
  note.type = wave;
  note.frequency.setValueAtTime(from * pitch, now);
  note.frequency.exponentialRampToValueAtTime(to * pitch, now + length);
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(gain, now + 0.005);
  envelope.gain.exponentialRampToValueAtTime(0.001, now + length);
  note.connect(envelope).connect(ready.destination);

  function disconnect() {
    note.disconnect();
    envelope.disconnect();
    stopPlaying = undefined;
  }
  stopPlaying = () => {
    note.onended = null;
    note.stop();
    disconnect();
  };
  note.onended = disconnect;
  note.start(now);
  note.stop(now + length);
  nextToneAt = now + (result ? length : 0.07);
}
