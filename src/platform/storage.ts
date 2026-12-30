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
function current() {
  const value = localStorage.getItem(revisionKey);
  if (revision === undefined) revision = value;
  return revision === value;
}
export function read<T>(k: string, fallback: T): T {
  try {
    current();
    return JSON.parse(localStorage.getItem(prefix + k) ?? "null") ?? fallback;
  } catch {
    warn();
    return fallback;
  }
}
export function write(k: string, v: unknown) {
  try {
    if (!current()) {
      warn("其他页面已恢复存档，请刷新后再玩");
      return;
    }
    if (v === null) localStorage.removeItem(prefix + k);
    else localStorage.setItem(prefix + k, JSON.stringify(v));
  } catch {
    warn();
  }
}
