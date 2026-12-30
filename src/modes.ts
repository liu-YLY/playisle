import { defaultMode, gameModes, modeName, type Game } from "./catalog";
import { read, write } from "./platform/storage";
export function selectMode(id: Game) {
  const modes = gameModes(id);
  const requested =
    new URLSearchParams(location.search).get("mode") ??
    read(id + ":mode", defaultMode(id));
  const selected = modes.includes(requested) ? requested : defaultMode(id);
  write(id + ":mode", selected);
  return selected;
}
export function modeBar(
  id: Game,
  current: string,
  board: HTMLElement,
  beforeChange?: () => void,
) {
  const bar = document.createElement("div");
  bar.className = "modeBar";
  const label = document.createElement("label");
  label.textContent =
    id === "memory" || id === "match3"
      ? "玩法"
      : id === "nonogram" || id === "linkup"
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
    location.assign("?mode=" + mode);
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
