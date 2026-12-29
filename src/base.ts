import "./style.css";
export const root = import.meta.env.BASE_URL;
export const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
import type { Game } from "./catalog";
export const key = (id: Game, kind: string, mode = "classic") =>
  id + ":" + mode + ":" + kind;
const prefix = "arcade:v1:";
function warn() {
  if (!$("#warning"))
    document.body.insertAdjacentHTML(
      "beforeend",
      '<p id="warning">当前浏览器无法保存进度</p>',
    );
}
export function read<T>(k: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(prefix + k) ?? "null") ?? fallback;
  } catch {
    warn();
    return fallback;
  }
}
export function write(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(prefix + k);
    else localStorage.setItem(prefix + k, JSON.stringify(v));
  } catch {
    warn();
  }
}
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
