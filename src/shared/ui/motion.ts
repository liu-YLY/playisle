import { read, writePreference } from "../../platform/storage/local";

// This display choice stays on the device. OS-level reduced motion takes priority.
const system = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
export function reducedMotion() {
  return system.matches || root.classList.contains("reduce-motion");
}
export function applyMotionPreference() {
  root.classList.toggle("reduce-motion", read("reduceMotion", false));
}
export function motionControl(input: HTMLInputElement) {
  function sync() {
    input.checked = reducedMotion();
    input.disabled = system.matches;
    input.title = system.matches ? "已跟随系统减少动画" : "仅在当前浏览器生效";
  }
  input.onchange = () => {
    if (writePreference("reduceMotion", input.checked))
      root.classList.toggle("reduce-motion", input.checked);
    else sync();
  };
  system.addEventListener("change", sync);
  sync();
}
