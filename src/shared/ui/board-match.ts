import { defaultMode } from "../../platform/catalog";
import { $, key, read } from "./base";
import type { page } from "./game";
import { modeBar, selectMode } from "./modes";
import "./board-match.css";

type BoardGame = "gomoku" | "connect-four" | "reversi";
type UI = ReturnType<typeof page>;
export type Settings = { second?: boolean; restricted?: boolean };
export type Exercise = {
  title: string;
  moves: number[];
  goal: string;
  solution: number;
  detail: string;
};

export function match<T extends Settings>(
  id: BoardGame,
  exercises: Exercise[],
) {
  const index = Number(new URLSearchParams(location.search).get("puzzle")) - 1;
  const puzzle = exercises[index];
  const mode = puzzle ? read(id + ":mode", defaultMode(id)) : selectMode(id);
  const local = mode === "local";
  const saved = puzzle ? null : read<T | null>(key(id, "run", mode), null);
  const settings: Settings = {};
  if (saved?.second && !local) settings.second = true;
  if (saved?.restricted && id === "gomoku") settings.restricted = true;
  const labels = id === "connect-four" ? ["红", "黄"] : ["黑", "白"];
  function mount(ui: UI, cancel: () => void, started: () => boolean) {
    const row = document.createElement("div");
    row.className = "matchTools";
    if (puzzle) {
      ui.board.before(row);
      $("#best").parentElement!.hidden = true;
      const select = document.createElement("select");
      select.setAttribute("aria-label", "选择残局");
      exercises.forEach((e, i) =>
        select.add(
          new Option(
            i + 1 + " · " + e.title,
            String(i + 1),
            false,
            index === i,
          ),
        ),
      );
      select.onchange = () => location.assign("?puzzle=" + select.value);
      row.append("残局练习", select);
      const link = document.createElement("a");
      link.href = "?mode=" + encodeURIComponent(mode);
      link.textContent = "返回对局";
      row.append(link);
      return;
    }
    modeBar(id, mode, ui.board, cancel);
    row.classList.add("matchSettings");
    $(".controls").after(row);
    function toggle(name: keyof Settings, description: () => string) {
      const button = document.createElement("button");
      button.id = name;
      function sync() {
        button.textContent = description();
        button.setAttribute("aria-pressed", String(!!settings[name]));
      }
      button.onclick = () => {
        const apply = () => {
          cancel();
          if (settings[name]) delete settings[name];
          else settings[name] = true;
          sync();
          ui.restart();
        };
        if (started())
          ui.confirmSwitch(
            name === "second" ? "更换执子？" : "切换规则？",
            "将重新开局，累计战绩会保留。",
            apply,
          );
        else apply();
      };
      sync();
      row.append(button);
    }
    if (!local)
      toggle("second", () => "执" + labels[settings.second ? 1 : 0] + " ⇄");
    if (id === "gomoku")
      toggle("restricted", () =>
        settings.restricted ? "黑方禁手开" : "黑方禁手关",
      );
    row.insertAdjacentHTML("beforeend", '<a href="?puzzle=1">残局练习 ↗</a>');
  }
  function answer(ui: UI, at: number, solution: () => Frame) {
    function diagram() {
      const grid = document.createElement("span");
      grid.className = "reviewGrid";
      $("dialog p").prepend(grid);
      render(grid, solution());
    }
    const ok = at === puzzle.solution;
    ui.ask(
      ok ? "解题成功！" : "再想一想",
      ok ? puzzle.detail : "这步未达成目标。再试一次，或查看解法。",
      {
        ...(ok
          ? {
              下一题: () =>
                location.assign(
                  "?puzzle=" + (((index + 1) % exercises.length) + 1),
                ),
            }
          : {
              查看解法: () => {
                ui.ask("解法", puzzle.detail, { 再试一次: ui.restart });
                diagram();
              },
            }),
        再试一次: ui.restart,
        返回对局: () => location.assign("?mode=" + mode),
      },
    );
    if (ok) diagram();
  }
  return { mode, local, saved, settings, puzzle, mount, answer };
}

export type Frame = { cells: number[]; last?: number; label: string };
function render(grid: HTMLElement, frame: Frame) {
  grid.innerHTML = frame.cells
    .map(
      (v, j) =>
        '<i data-stone="' +
        v +
        '" class="' +
        (frame.last === j ? "lastMove" : "") +
        '"></i>',
    )
    .join("");
}
// Keep the live board untouched. The normal dialog lifecycle stops clocks and AI.
export function review(ui: UI, frames: Frame[], back?: () => void, base = 0) {
  const close = back ?? (() => $<HTMLDialogElement>("dialog").close());
  ui.ask(
    "对局复盘",
    "",
    back ? { 返回结果: back } : { 继续对局: close },
    close,
  );
  const panel = $("dialog p");
  panel.innerHTML = `<span class="reviewGrid"></span>
    <strong class="reviewCaption" aria-live="polite"></strong>
    <input id="ply" type="range" aria-label="复盘手数" min="0" max="${frames.length - 1}" value="${frames.length - 1}">
    <span class="reviewKeys"><button>起点</button><button>上一步</button><button>下一步</button><button>末手</button></span>`;
  const grid = $(".reviewGrid"),
    input = $<HTMLInputElement>("#ply");

  const buttons = panel.querySelectorAll("button");
  function draw() {
    const i = input.valueAsNumber,
      frame = frames[i];
    render(grid, frame);
    $(".reviewCaption").textContent =
      base + i + " / " + (base + frames.length - 1) + " 手 · " + frame.label;
    buttons[0].disabled = buttons[1].disabled = i === 0;
    buttons[2].disabled = buttons[3].disabled = i === frames.length - 1;
  }
  input.oninput = draw;
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        input.valueAsNumber = [
          0,
          input.valueAsNumber - 1,
          input.valueAsNumber + 1,
          frames.length - 1,
        ][i];
        draw();
      }),
  );
  draw();
}
