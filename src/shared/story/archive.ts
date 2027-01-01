import { count, record } from "../../platform/storage/validation.ts";

export type Bookmark<S> = {
  save: S;
  time: number;
};

export type Archive<S, R extends string = string> = {
  slots: (Bookmark<S> | null)[];
  previous?: Bookmark<S>;
  routes: Partial<Record<R, S>>;
};

export function emptyArchive<S, R extends string = string>(
  slots = 3,
): Archive<S, R> {
  return { slots: Array<Bookmark<S> | null>(slots).fill(null), routes: {} };
}

export function bookmark<S>(save: S, time = Date.now()): Bookmark<S> {
  return { save, time };
}

export function validBookmark<S>(
  value: unknown,
  validSave: (save: Record<string, unknown>) => boolean,
): value is Bookmark<S> {
  return (
    record(value) &&
    count(value.time) &&
    value.time <= 8640000000000000 &&
    record(value.save) &&
    validSave(value.save)
  );
}

export function updateArchive<S, R extends string>(
  stored: Archive<S, R>,
  shown: Archive<S, R>,
  update: (archive: Archive<S, R>) => void,
): Archive<S, R> | null {
  if (JSON.stringify(stored) !== JSON.stringify(shown)) return null;
  update(stored);
  return stored;
}

export function addRecord<T extends string>(
  records: readonly T[],
  id: T,
): T[] | null {
  return records.includes(id) ? null : [...records, id];
}
