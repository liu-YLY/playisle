import "../styles/base.css";
import { applyMotionPreference } from "./motion";
import { tone } from "../audio/tone";
import { read, writePreference } from "../../platform/storage/local";
export { tone };
export { read, write, key } from "../../platform/storage/local";

export const root = import.meta.env.BASE_URL;
export const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
export function header(back = false) {
  applyMotionPreference();
  $("main").innerHTML =
    `<header><a class="logo" href="${root}"><img src="${root}logo.svg" alt="">小玩岛</a><div class="tools">` +
    (back ? `<a href="${root}" class="homeLink">← 大厅</a>` : "") +
    '<button id="sound"></button><button id="theme"></button></div></header>';
  let dark = read("dark", false),
    muted = read("muted", false);
  function paint() {
    document.documentElement.classList.toggle("dark", dark);
    $("#theme").setAttribute("aria-pressed", String(dark));
    $("#sound").setAttribute("aria-pressed", String(!muted));
    $("#theme").textContent = dark ? "☀ 浅色" : "☾ 深色";
    $("#sound").textContent = muted ? "音效关" : "音效开";
  }
  $("#theme").onclick = () => {
    if (writePreference("dark", !dark)) dark = !dark;
    paint();
  };
  $("#sound").onclick = () => {
    if (writePreference("muted", !muted)) muted = !muted;
    paint();
    tone();
  };
  paint();
}
