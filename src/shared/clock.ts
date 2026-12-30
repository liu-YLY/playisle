import { formatTime } from "../platform/catalog";
// Save elapsed play time, never a wall-clock timestamp.
export function stopwatch(display: HTMLElement) {
  let elapsed = 0,
    start = 0,
    tick: number | undefined;
  const time = () =>
    elapsed + (tick === undefined ? 0 : performance.now() - start);
  function paint() {
    const text = formatTime(Math.floor(time() / 1000));
    if (display.textContent !== text) display.textContent = text;
  }
  function stop() {
    elapsed = time();
    clearTimeout(tick);
    tick = undefined;
    paint();
  }
  function schedule(ms: number) {
    tick = window.setTimeout(
      () => {
        paint();
        schedule(time());
      },
      Math.ceil(1000 - (ms % 1000)),
    );
  }
  return {
    time,
    stop,
    reset(ms = 0) {
      stop();
      elapsed = ms;
      paint();
    },
    start() {
      if (tick !== undefined) return;
      start = performance.now();
      schedule(elapsed);
    },
  };
}
