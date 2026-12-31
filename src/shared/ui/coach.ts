export type Candidate<Reason extends string> = {
  p: number;
  score: number;
  reason: Reason;
  estimatedWin?: number;
  note?: string;
};

type Analysis<Reason extends string> = {
  candidates: Candidate<Reason>[];
  note?: string;
};

export function coachPanel<Query, Reason extends string>(
  board: HTMLElement,
  createWorker: () => Worker,
  target: (at: number) => HTMLButtonElement,
  position: (at: number) => string,
  reasons: Record<Reason, string>,
) {
  const panel = document.createElement("section");
  panel.className = "coachPanel";
  panel.setAttribute("aria-label", "陪练分析");
  panel.innerHTML = '<h2>陪练分析</h2><p role="status"></p><ol></ol>';
  board.parentElement!.append(panel);
  const status = panel.querySelector("p")!;
  const list = panel.querySelector("ol")!;
  let pending: Worker | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const marked: HTMLButtonElement[] = [];
  type AnalyzeOptions = { timeoutMs?: number; fallback?: Query };

  function clear(statusText = "落子后会更新分析。") {
    pending?.terminate();
    pending = undefined;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    for (const button of marked) {
      delete button.dataset.candidate;
      button.removeAttribute("aria-describedby");
    }
    marked.length = 0;
    status.textContent = statusText;
    list.replaceChildren();
  }
  function run(query: Query, initial: string, options?: AnalyzeOptions) {
    clear(initial);
    function unavailable() {
      clear("暂时无法分析，可以继续落子。");
    }
    try {
      const worker = createWorker();
      pending = worker;
      if (options?.timeoutMs && options.fallback) {
        const fallback = options.fallback;
        timer = setTimeout(() => {
          if (pending !== worker) return;
          worker.terminate();
          pending = undefined;
          timer = undefined;
          run(fallback, "高强度推荐超时，改为三级策略分析…");
        }, options.timeoutMs);
      }
      worker.onerror = () => {
        if (pending === worker) unavailable();
      };
      worker.onmessage = ({ data }: MessageEvent<Analysis<Reason>>) => {
        if (pending !== worker) return;
        const { candidates, note } = data;
        clear(
          candidates.length
            ? (note ? note + " " : "") + "选择候选点可定位到棋盘。"
            : "当前没有合法落点。",
        );
        candidates.forEach(
          ({ p, score, reason, estimatedWin, note }, index) => {
            const dot = target(p);
            const item = document.createElement("li");
            const label = document.createElement("button");
            const description = document.createElement("span");
            item.id = "coach-candidate-" + (index + 1);
            label.textContent = position(p);
            label.onclick = () => dot.focus();
            description.textContent = note
              ? note + " · " + reasons[reason]
              : reasons[reason] +
                (estimatedWin === undefined
                  ? " · 局势分 " + score
                  : " · 参考胜率 " + estimatedWin + "%");
            dot.dataset.candidate = String(index + 1);
            dot.setAttribute("aria-describedby", item.id);
            marked.push(dot);
            item.append(label, description);
            list.append(item);
          },
        );
      };
      worker.postMessage(query);
    } catch {
      unavailable();
    }
  }
  function analyze(query: Query, options?: AnalyzeOptions) {
    run(query, "正在分析当前局面…", options);
  }
  return { analyze, clear };
}
