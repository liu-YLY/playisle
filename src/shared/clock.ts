import { formatTime } from "../platform/catalog";
// Save elapsed play time, never a wall-clock timestamp.
export function stopwatch(display: HTMLElement) {
  let elapsed = 0,
    start = 0,
    tick: number | undefined;
  const time = () =>
    elapsed + (tick === undefined ? 0 : performance.now() - start);
  function paint() {
    display.textContent = formatTime(Math.floor(time() / 1000));
  }
  function stop() {
    elapsed = time();
    clearInterval(tick);
    tick = undefined;
    paint();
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
      tick = window.setInterval(paint, 200);
    },
  };
}
