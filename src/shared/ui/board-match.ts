import { defaultMode, gameModes, modeName } from "../../platform/catalog";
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
  supportsCoach = false,
) {
  const params = new URLSearchParams(location.search);
  const index = Number(params.get("puzzle")) - 1;
  const puzzle = exercises[index];
  const coach = supportsCoach && !puzzle && params.get("coach") === "1";
  const mode = puzzle
    ? read(id + ":mode", defaultMode(id))
    : selectMode(id, coach);
  const local = mode === "local";
  const saved =
    puzzle || coach ? null : read<T | null>(key(id, "run", mode), null);
  const settings: Settings = {};
  if (!local && (coach ? params.get("second") === "1" : saved?.second))
    settings.second = true;
  if (
    id === "gomoku" &&
    (coach ? params.get("restricted") === "1" : saved?.restricted)
  )
    settings.restricted = true;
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
    if (coach) {
      $("#best").parentElement!.hidden = true;
      row.insertAdjacentHTML(
        "beforeend",
        '<strong>AI 陪练</strong><label>陪练强度 <select aria-label="陪练强度"></select></label><a href="?">返回正式局</a>',
      );
      const strength = row.querySelector("select")!;
      for (const option of gameModes(id))
        strength.add(
          new Option(modeName(id, option), option, false, option === mode),
        );
      strength.onchange = () => {
        const next = strength.value;
        const apply = () => {
          cancel();
          const query = new URLSearchParams({ coach: "1", mode: next });
          const second = local ? params.get("second") === "1" : settings.second;
          if (second) query.set("second", "1");
          if (settings.restricted) query.set("restricted", "1");
          location.assign("?" + query);
        };
        if (started()) {
          // 取消确认时下拉框回到当前强度，避免显示与实际模式不一致
          strength.value = mode;
          ui.confirmSwitch("更换陪练强度？", "将重新开始本次练习。", apply);
        } else apply();
      };
    } else {
      modeBar(id, mode, ui.board, cancel);
    }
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
            coach ? "将重新开始本次练习。" : "将重新开局，累计战绩会保留。",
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
    if (!coach) {
      row.insertAdjacentHTML("beforeend", '<a href="?puzzle=1">残局练习 ↗</a>');
      if (supportsCoach)
        row.insertAdjacentHTML(
          "beforeend",
          `<a href="?coach=1&amp;mode=${encodeURIComponent(mode)}">AI 陪练 ↗</a>`,
        );
    }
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
  return { mode, local, saved, settings, puzzle, coach, mount, answer };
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
        input.dispatchEvent(new Event("input"));
      }),
  );
  draw();
}
