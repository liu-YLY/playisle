export type MoveTask = {
  onmessage: ((event: MessageEvent<number>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  terminate(): void;
};

// A suspended or replaced board must never receive an earlier move.
export function computerTurn() {
  let timer: number | undefined, deadline: number | undefined;
  let worker: MoveTask | undefined;
  function cancel() {
    clearTimeout(timer);
    clearTimeout(deadline);
    timer = deadline = undefined;
    worker?.terminate();
    worker = undefined;
  }
  function schedule(
    calculate: () => number | MoveTask,
    apply: (at: number) => void,
    fallback: () => number,
    limit?: number,
  ) {
    if (timer !== undefined || worker) return;
    const start = performance.now();
    timer = window.setTimeout(() => {
      timer = undefined;
      let result: number | MoveTask;
      try {
        result = calculate();
      } catch {
        apply(fallback());
        return;
      }
      if (typeof result === "number") {
        apply(result);
        return;
      }
      worker = result;
      function recover() {
        if (worker !== result) return;
        cancel();
        apply(fallback());
      }
      if (limit !== undefined)
        deadline = window.setTimeout(
          recover,
          Math.max(0, limit - (performance.now() - start)),
        );
      result.onerror = (event) => {
        event.preventDefault();
        recover();
      };
      result.onmessage = ({ data }: MessageEvent<number>) => {
        if (worker !== result) return;
        cancel();
        apply(data);
      };
    }, 480);
  }
  return { cancel, schedule };
}
