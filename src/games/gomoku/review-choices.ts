import type { PositionReview } from "./review-position";

function odds({ win, score }: PositionReview["candidates"][number]) {
  return win === undefined
    ? "样本不足 · 局势分 " + score
    : "参考胜率 " + win + "%";
}

export function reviewChoices(
  dialog: HTMLDialogElement,
  createWorker: () => Worker,
  moves: number[],
  restricted: boolean,
  second?: boolean,
) {
  const grid = dialog.querySelector<HTMLElement>(".reviewGrid")!;
  const ply = dialog.querySelector<HTMLInputElement>("#ply")!;
  const controls = dialog.querySelector(".reviewKeys")!;
  const wrap = document.createElement("section");
  wrap.className = "reviewChoices";
  wrap.setAttribute("aria-label", "下一手候选");
  wrap.innerHTML =
    '<h3>下一手候选</h3><div class="reviewOwnMoves" hidden><button type="button">我的上一手</button><button type="button">我的下一手</button></div><div role="status"></div><div class="reviewPlayed"></div><ol></ol><div class="reviewOddsNote" hidden>参考胜率按双方三级策略续走估计。</div>';
  controls.after(wrap);

  const steps = wrap.querySelector<HTMLElement>(".reviewOwnMoves")!;
  const [previous, next] = steps.querySelectorAll("button");
  const status = wrap.querySelector<HTMLElement>("[role=status]")!;
  const played = wrap.querySelector<HTMLElement>(".reviewPlayed")!;
  const list = wrap.querySelector("ol")!;
  const note = wrap.querySelector<HTMLElement>(".reviewOddsNote")!;
  const job = new AbortController();
  const { signal } = job;
  const cached = new Map<number, PositionReview>();
  const own = moves.flatMap((_, i) =>
    second !== undefined && i % 2 === Number(second) ? [i] : [],
  );
  steps.hidden = !own.length;
  let worker: Worker | undefined;
  let timer: number | undefined;

  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
  }

  function clear() {
    for (const point of grid.querySelectorAll<HTMLElement>(
      "[data-review-choice], [data-review-played]",
    )) {
      delete point.dataset.reviewChoice;
      delete point.dataset.reviewPlayed;
      delete point.dataset.reviewSelected;
    }
    note.hidden = true;
    played.textContent = "";
    list.replaceChildren();
  }

  function goTo(index: number) {
    ply.valueAsNumber = index;
    ply.dispatchEvent(new Event("input"));
  }

  function show(i: number, { candidates, actual }: PositionReview) {
    const color = i % 2 ? "白方" : "黑方";
    const player =
      second === undefined
        ? color
        : i % 2 === Number(second)
          ? "你执" + color[0]
          : "电脑执" + color[0];
    status.textContent = candidates.length
      ? "第 " + (i + 1) + " 手前 · " + player
      : "当前局面没有下一手候选";
    note.hidden = !candidates.length;
    if (actual) {
      const point = grid.children[actual.at] as HTMLElement;
      point.dataset.reviewPlayed = "";
      played.textContent = candidates.some(({ at }) => at === actual.at)
        ? "实战 " + actual.label
        : "实战 " +
          actual.label +
          " · " +
          actual.explanation +
          " · " +
          odds(actual);
    }
    candidates.forEach((candidate, index) => {
      const dot = grid.children[candidate.at] as HTMLElement;
      dot.dataset.reviewChoice = String(index + 1);
      const item = document.createElement("li");
      const row = document.createElement("div");
      const label = document.createElement("button");
      const description = document.createElement("span");
      const value = document.createElement("strong");
      label.type = "button";
      label.textContent =
        candidate.label + (candidate.at === actual?.at ? " · 实战" : "");
      label.onclick = () => {
        grid
          .querySelector("[data-review-selected]")
          ?.removeAttribute("data-review-selected");
        dot.dataset.reviewSelected = "";
        dot.scrollIntoView({ block: "nearest" });
      };
      description.textContent = candidate.explanation;
      value.textContent = odds(candidate);
      row.append(label, description, value);
      item.append(row);
      list.append(item);
    });
  }

  function analyze() {
    stop();
    clear();
    const i = ply.valueAsNumber;
    const before = own.filter((j) => j < i).at(-1);
    const after = own.find((j) => j > i);
    previous.disabled = before === undefined;
    next.disabled = after === undefined;
    previous.onclick = before === undefined ? null : () => goTo(before);
    next.onclick = after === undefined ? null : () => goTo(after);
    if (!dialog.open || !wrap.isConnected) return;
    if (document.hidden) {
      status.textContent = "候选分析已暂停";
      return;
    }
    const existing = cached.get(i);
    if (existing) {
      show(i, existing);
      return;
    }
    status.textContent = "正在分析第 " + (i + 1) + " 手…";
    timer = window.setTimeout(() => {
      if (!dialog.open || !wrap.isConnected) return;
      function fail() {
        stop();
        status.textContent = "暂时无法分析，切换手数可重试。";
      }
      try {
        const task = createWorker();
        worker = task;
        task.onerror = () => {
          if (worker === task) fail();
        };
        task.onmessage = ({ data }: MessageEvent<PositionReview>) => {
          if (worker !== task) return;
          stop();
          if (!dialog.open || !wrap.isConnected || i !== ply.valueAsNumber)
            return;
          cached.set(i, data);
          show(i, data);
        };
        task.postMessage({
          moves: moves.slice(0, i),
          restricted,
          actual: moves[i],
          reviewPosition: true,
        });
      } catch {
        fail();
      }
    }, 80);
  }

  function dispose() {
    stop();
    job.abort();
  }
  ply.addEventListener("input", analyze, { signal });
  dialog.addEventListener(
    "close",
    () => {
      if (!dialog.open || !wrap.isConnected) dispose();
    },
    { signal },
  );
  window.addEventListener("pagehide", dispose, { signal });
  document.addEventListener("visibilitychange", analyze, { signal });
  goTo(own.at(-1) ?? (second === undefined ? moves.length - 1 : moves.length));
}
