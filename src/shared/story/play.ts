import { $, key, read, tone, write } from "../ui/base";
import { page } from "../ui/game";
import type { Game } from "../../platform/catalog";
import type { Path, Story } from "./path";
import "./style.css";

export type Scene = [choice: string, heading: string, text: string];

export function play(
  id: Game,
  story: Story,
  book: Record<string, Scene>,
  chapters: string[],
  prompt: (path: Path) => string,
  rules: string,
) {
  const recordsKey = key(id, "records");
  const saved = read<{ path: string[] } | null>(key(id, "run"), null);
  let path = saved?.path ?? [];
  const ui = page(id, "", rules, () => {
    path = [];
    draw(true);
  });
  ui.board.insertAdjacentHTML(
    "afterend",
    '<details class="field-notes"><summary></summary><div></div></details>',
  );
  const summary = $(".field-notes summary");
  function draw(focus = false) {
    const current = path.at(-1) ?? "start";
    const finished = story.endings.includes(current);
    const act = story.act(path);
    const records = read<string[]>(recordsKey, []);
    const [, heading, text] = book[current];
    const options = finished ? [] : story.routes(path);
    ui.update(
      path.length,
      path.length && !finished ? { path } : null,
      finished || act > 0,
      finished ? 3 : act,
    );
    ui.board.innerHTML = `<div class="folio-line"><span>${finished ? "终章" : chapters[act]}</span><span>${finished ? "已收录" : prompt(path)}</span></div>
     <h2 tabindex="-1">${heading}</h2><p>${text}</p>
     <div class="forks">${options.map((choice) => `<button data-step="${choice}">${book[choice][0]}</button>`).join("")}</div>`;
    summary.textContent = `手记 · ${path.length} 条  结局 ${records.length} / ${story.endings.length}`;
    $(".field-notes div").innerHTML =
      path
        .slice()
        .reverse()
        .map(
          (step) =>
            `<section><strong>${book[step][1]}</strong><p>${book[step][2]}</p></section>`,
        )
        .join("") +
      (records.length
        ? `<p>已见结局  ${records.map((step) => book[step][1]).join("、")}</p>`
        : "") +
      (path.length ? "" : "<p>行动与发现会记在这里，随时可以翻看。</p>");
    if (focus) {
      const title = $("#board h2");
      title.focus({ preventScroll: true });
      ui.board.scrollIntoView({ block: "nearest" });
    }
  }
  ui.board.addEventListener("click", (e) => {
    const step = (e.target as Element).closest<HTMLButtonElement>(
      "button[data-step]",
    )?.dataset.step;
    if (!step || ui.blocked() || !story.routes(path).includes(step)) return;
    ui.start();
    path.push(step);
    if (story.endings.includes(step)) {
      const records = read<string[]>(recordsKey, []);
      if (!records.includes(step)) write(recordsKey, [...records, step]);
      ui.finish();
    }
    tone();
    draw(true);
  });
  draw();
  if (saved) ui.resume();
}
