import { read } from "../../platform/storage/local";
let audio: AudioContext | undefined;
export function tone(high = false) {
  if (read("muted", false) || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const a = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  a.frequency.value = high ? 720 : 390;
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  a.connect(gain).connect(audio.destination);
  a.start();
  a.stop(now + 0.1);
}
