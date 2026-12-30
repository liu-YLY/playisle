import {
  defaultMode,
  type Game,
  gameModes,
  modeName,
} from "../../platform/catalog";
import { read, write } from "../../platform/storage/local";
export function selectMode(id: Game, practice = false) {
  const modes = gameModes(id);
  const saved = read<string | null>(id + ":mode", null);
  const requested =
    new URLSearchParams(location.search).get("mode") ??
    saved ??
    defaultMode(id);
  const selected = modes.includes(requested) ? requested : defaultMode(id);
  if (!practice && saved !== selected) write(id + ":mode", selected);
  return selected;
}
export function modeBar(
  id: Game,
  current: string,
  board: HTMLElement,
  beforeChange?: () => void,
  practice = false,
) {
  const bar = document.createElement("div");
  bar.className = "modeBar";
  const label = document.createElement("label");
  label.textContent = [
    "breakout",
    "memory",
    "match3",
    "2048",
    "snake",
    "catch-cat",
    "bubbles",
  ].includes(id)
    ? "玩法"
    : ["nonogram", "linkup", "fifteen", "minesweeper"].includes(id)
      ? "规格"
      : id === "sudoku"
        ? "题目难度"
        : id === "gomoku"
          ? "陪练段级"
          : "电脑难度";
  const select = document.createElement("select");
  select.setAttribute("aria-label", label.textContent);
  const options = gameModes(id);
  for (const mode of options)
    select.add(new Option(modeName(id, mode), mode, false, current === mode));
  const change = (mode: string) => {
    beforeChange?.();
    location.assign("?mode=" + mode + (practice ? "&train=1" : ""));
  };
  select.onchange = () => change(select.value);
  label.append(select);
  const position = options.indexOf(current);
  function arrow(n: number) {
    const button = document.createElement("button");
    button.textContent = n < 0 ? "‹" : "›";
    button.setAttribute("aria-label", n < 0 ? "上一档" : "下一档");
    button.disabled = !options[position + n];
    button.onclick = () => change(options[position + n]);
    return button;
  }
  bar.append(arrow(-1), label, arrow(1));
  const extra = options.includes("local")
    ? "local"
    : options.includes("daily")
      ? "daily"
      : null;
  if (extra) {
    const shortcut = document.createElement("a");
    shortcut.href = "?mode=" + (current === extra ? defaultMode(id) : extra);
    shortcut.textContent =
      current === extra
        ? extra === "local"
          ? "人机"
          : "练习"
        : modeName(id, extra);
    shortcut.onclick = (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey)
        beforeChange?.();
    };
    bar.append(shortcut);
  }
  board.before(bar);
}

// A campaign keeps one active board. Switching levels may replace that board,
// but never rolls back the highest level already unlocked.
export function stagePicker(
  ui: ReturnType<typeof import("./game").page>,
  length: number,
  started: () => boolean,
  select: (level: number) => void,
) {
  const picker = document.createElement("select");
  picker.setAttribute("aria-label", "选择关卡");
  for (let i = 0; i < length; i++)
    picker.add(new Option("第 " + (i + 1) + " 关", String(i)));
  document.querySelector(".modeBar")!.append(picker);
  let current = 0;
  picker.onchange = () => {
    const next = Number(picker.value);
    picker.value = String(current);
    const apply = () => {
      select(next);
      ui.restart();
    };
    if (started())
      ui.confirmSwitch(
        "切换关卡？",
        "将重新开始所选关卡，已解锁关卡保留。",
        apply,
      );
    else apply();
  };
  return (level: number, cleared: number) => {
    current = level;
    picker.value = String(level);
    for (const o of picker.options) o.disabled = Number(o.value) > cleared;
  };
}
