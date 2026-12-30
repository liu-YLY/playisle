import { dateKey } from "./statistics.ts";
export function dailySeed(date: string) {
  return Number(date.replaceAll("-", ""));
}
