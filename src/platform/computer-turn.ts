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
  ) {
    if (timer !== undefined || worker) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      const result = calculate();
      if (typeof result === "number") {
        apply(result);
        return;
      }
      worker = result;
      result.onmessage = ({ data }: MessageEvent<number>) => {
        if (worker !== result) return;
        cancel();
        apply(data);
      };
    }, 480);
  }
  return { cancel, schedule };
}
