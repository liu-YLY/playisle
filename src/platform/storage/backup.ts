import { modeName } from "../catalog.ts";
import { slots } from "../library.ts";
import { prefix, revisionKey } from "./local.ts";
import { type Data, record } from "./validation.ts";
import { checks } from "./schema.ts";

export type Backup = {
  format: "playisle";
  version: 1;
  createdAt: string;
  data: Data;
};
export const undoKey = prefix + "beforeImport";

function validate(b: unknown, local = false): asserts b is Backup {
  if (
    !record(b) ||
    b.format !== "playisle" ||
    b.version !== 1 ||
    typeof b.createdAt !== "string" ||
    !Number.isFinite(Date.parse(b.createdAt)) ||
    !record(b.data)
  )
    throw Error("请选择小玩岛导出的 JSON 备份，当前仅支持格式版本 1。");
  for (const [k, v] of Object.entries(b.data)) {
    if (checks.get(k)?.(v, b.data)) continue;
    const slot = slots.find((s) => s.slot === k);
    if (slot && local) {
      const { game, mode } = slot;
      throw Error(
        `本机「${[game.title, modeName(game.id, mode)].filter(Boolean).join(" · ")}」的进度异常。请先检查该局，确认可放弃后在游戏中重新开局，再重试。其他存档未更改。`,
      );
    }
    throw Error("文件含有无法识别或损坏的存档，请检查文件和版本。");
  }
}
export function parseBackup(text: string) {
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    throw Error("文件不是有效的 JSON，未更改任何进度。");
  }
  validate(b);
  if (!Object.keys(b.data).length) throw Error("备份为空，没有可恢复的记录。");
  return b;
}
export function snapshot(storage: Storage): Backup {
  const data: Data = {};
  for (const k of checks.keys()) {
    const raw = storage.getItem(prefix + k);
    if (raw !== null) data[k] = JSON.parse(raw);
  }
  const b: Backup = {
    format: "playisle",
    version: 1,
    createdAt: new Date().toISOString(),
    data,
  };
  validate(b, true);
  return b;
}
function replace(storage: Storage, data: Data) {
  for (const k of checks.keys())
    if (!Object.hasOwn(data, k)) storage.removeItem(prefix + k);
  for (const [k, v] of Object.entries(data))
    storage.setItem(prefix + k, JSON.stringify(v));
}
// The previous snapshot is not part of the export. Save it before replacing any game.
export function restore(storage: Storage, incoming: Backup, expected: Backup) {
  validate(incoming);
  const before = snapshot(storage);
  if (JSON.stringify(before.data) !== JSON.stringify(expected.data))
    throw Error("预览后本机存档发生变化，请重新选择备份。");
  const previous = storage.getItem(undoKey);
  const revision = storage.getItem(revisionKey);
  // Save the undo point before touching any existing game key.
  storage.setItem(undoKey, JSON.stringify(before));
  try {
    storage.setItem(revisionKey, String(Number(revision) + 1));
    replace(storage, incoming.data);
  } catch {
    storage.removeItem(undoKey);
    if (revision === null) storage.removeItem(revisionKey);
    else storage.setItem(revisionKey, revision);
    replace(storage, before.data);
    if (previous !== null) storage.setItem(undoKey, previous);
    throw Error("写入失败，已恢复原存档。请检查可用空间。");
  }
}
export function previousBackup(storage: Storage) {
  const raw = storage.getItem(undoKey);
  if (!raw) return null;
  const b: unknown = JSON.parse(raw);
  validate(b);
  return b;
}
