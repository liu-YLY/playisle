import type { ReviewPoint } from "./odds";
import { reviewChoices } from "./review-choices";

export function reviewCoach(
  moves: number[],
  restricted: boolean,
  second?: boolean,
) {
  const createWorker = () =>
    new Worker(new URL("./coach.worker.ts", import.meta.url), {
      type: "module",
    });
  const dialog = document.querySelector("dialog")!;
  reviewChoices(dialog, createWorker, moves, restricted, second);
  const wrap = document.createElement("section");
  wrap.className = "reviewCoach";
  wrap.innerHTML =
    '<button type="button">分析这局</button><p role="status"></p><canvas width="310" height="92" aria-hidden="true" hidden></canvas><ul></ul>';
  const action = wrap.querySelector("button")!;
  const status = wrap.querySelector("p")!;
  const canvas = wrap.querySelector("canvas")!;
  const summary = wrap.querySelector("ul")!;
  dialog.querySelector(".reviewChoices")!.after(wrap);
  action.onclick = () => {
    action.disabled = true;
    status.textContent = "正在分析复盘…";
    const job = new AbortController();
    const { signal } = job;
    let worker: Worker | undefined;
    function stop() {
      job.abort();
      worker?.terminate();
    }
    function retry(message: string) {
      stop();
      status.textContent = message;
      action.disabled = false;
    }
    function fail() {
      retry("暂时无法计算复盘。");
    }
    function show({ data }: MessageEvent<ReviewPoint[]>) {
      if (signal.aborted) return;
      stop();
      if (!dialog.open || !wrap.isConnected) return;
      action.hidden = true;
      status.textContent =
        "黑方参考胜率 · 双方按三级策略续走。长局抽样检查，折线留白处样本不足。";
      const line = canvas.getContext("2d");
      if (line) {
        canvas.hidden = false;
        const { width, height } = canvas;
        const padding = 4;
        line.strokeStyle = "#827882";
        line.beginPath();
        line.moveTo(padding, height / 2);
        line.lineTo(width - padding, height / 2);
        line.stroke();
        line.strokeStyle = "#a672eb";
        line.lineWidth = 2;
        line.beginPath();
        let connected = false;
        for (const { move, black } of data) {
          if (black === undefined) {
            connected = false;
            continue;
          }
          const x = padding + ((width - 2 * padding) * move) / moves.length;
          const y = padding + ((height - 2 * padding) * (100 - black)) / 100;
          if (connected) line.lineTo(x, y);
          else line.moveTo(x, y);
          line.rect(x - 1, y - 1, 2, 2);
          line.moveTo(x, y);
          connected = true;
        }
        line.stroke();
      }
      const ply = dialog.querySelector<HTMLInputElement>("#ply");
      for (const { move, black, note } of data) {
        if (black === undefined && !note) continue;
        const row = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "第 " + move + " 手后";
        button.onclick = () => {
          if (!ply) return;
          ply.value = String(move);
          ply.dispatchEvent(new Event("input"));
        };
        row.append(
          button,
          [black === undefined ? "" : "黑方 " + black + "%", note]
            .filter(Boolean)
            .join(" · "),
        );
        summary.append(row);
      }
    }
    dialog.addEventListener("close", stop, { signal });
    window.addEventListener("pagehide", stop, { signal });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) retry("已暂停复盘分析，可重新运行。");
      },
      { signal },
    );
    try {
      worker = createWorker();
      worker.onerror = fail;
      worker.onmessage = show;
      worker.postMessage({ moves, restricted, review: true });
    } catch {
      fail();
    }
  };
}
