import "./style.css";
export const root = import.meta.env.BASE_URL;
export const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
import { read, write } from "./platform/storage";
export { read, write, key } from "./platform/storage";
export function header(back = false) {
  $("main").innerHTML =
    `<header><a class="logo" href="${root}"><img src="${root}logo.svg" alt="">小玩岛</a><div class="tools">` +
    (back ? `<a href="${root}" class="homeLink">← 大厅</a>` : "") +
    '<button id="sound"></button><button id="theme"></button></div></header>';
  let dark = read("dark", false),
    muted = read("muted", false);
  function paint() {
    document.documentElement.classList.toggle("dark", dark);
    $("#theme").textContent = dark ? "☀ 浅色" : "☾ 深色";
    $("#sound").textContent = muted ? "音效关" : "音效开";
  }
  $("#theme").onclick = () => {
    dark = !dark;
    write("dark", dark);
    paint();
  };
  $("#sound").onclick = () => {
    muted = !muted;
    write("muted", muted);
    paint();
    tone();
  };
  paint();
}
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
