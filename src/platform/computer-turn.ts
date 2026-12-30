// A suspended or replaced board must never receive an earlier move.
export function computerTurn() {
  let timer: number | undefined, worker: Worker | undefined;
  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    worker?.terminate();
    worker = undefined;
  }
  function schedule(
    calculate: () => number | Worker,
    apply: (at: number) => void,
    fallback: () => number,
  ) {
    if (timer !== undefined || worker) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      let result: number | Worker;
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
      result.onerror = (event) => {
        if (worker !== result) return;
        event.preventDefault();
        cancel();
        apply(fallback());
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
