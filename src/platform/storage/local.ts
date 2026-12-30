import type { Game } from "../catalog.ts";
export const key = (id: Game, kind: string, mode = "classic") =>
  id + ":" + mode + ":" + kind;
export const prefix = "arcade:v1:";
function warn(message = "当前浏览器无法保存进度") {
  if (!document.querySelector("#warning"))
    document.body.insertAdjacentHTML(
      "beforeend",
      `<p id="warning">${message}</p>`,
    );
}
// A tab that predates a restore must not overwrite the restored game on pagehide.
export const revisionKey = prefix + "restoreRevision";
let revision: string | null | undefined;
// Compare against the last board seen by this game, including a cleared slot.
// An older tab can otherwise overwrite a newer move when it closes.
let activeRun: { name: string; raw: string | null } | undefined;
export function watchRun(k: string) {
  const name = prefix + k;
  try {
    activeRun = { name, raw: localStorage.getItem(name) };
  } catch {
    warn();
  }
}
function current() {
  const value = localStorage.getItem(revisionKey);
  if (revision === undefined) revision = value;
  return revision === value;
}
export function read<T>(k: string, fallback: T): T {
  try {
    if (revision === undefined) current();
    return JSON.parse(localStorage.getItem(prefix + k) ?? "null") ?? fallback;
  } catch {
    warn();
    return fallback;
  }
}
// A direct preference change is independent of the game or restore revision.
type Preferences = {
  dark: boolean;
  muted: boolean;
  reduceMotion: boolean;
  aiSeconds: 3 | 5 | 10;
};
export function writePreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K],
) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    warn("当前浏览器无法保存设置");
    return false;
  }
}
export function write(k: string, v: unknown) {
  try {
    if (!current()) {
      warn("其他页面已恢复存档，请刷新后再玩");
      return;
    }
    if (activeRun && localStorage.getItem(activeRun.name) !== activeRun.raw) {
      warn("另一页面已更新此局，当前页面不会保存，请刷新。");
      return;
    }
    const name = prefix + k;
    const raw = v === null ? null : JSON.stringify(v);
    // Only skip after the stale-tab and restore checks above.
    if (activeRun?.name === name && raw === activeRun.raw) return;
    if (raw === null) localStorage.removeItem(name);
    else localStorage.setItem(name, raw);
    if (activeRun?.name === name) activeRun.raw = raw;
    return true;
  } catch {
    warn();
  }
}
