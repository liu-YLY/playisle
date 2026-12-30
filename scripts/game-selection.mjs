import { existsSync, readFileSync } from "node:fs";

export function selectGames(registry, config) {
  if (config === undefined) return registry;
  const include = config?.include;
  const ids = new Set(registry.map(({ id }) => id));
  if (
    !Array.isArray(include) ||
    !include.length ||
    new Set(include).size !== include.length ||
    include.some((id) => !ids.has(id))
  )
    throw Error(
      "games.config.json 的 include 必须列出至少一个已注册的游戏 ID，且不能重复",
    );
  return registry.filter(({ id }) => include.includes(id));
}
export function configuredGames(registry) {
  const file = new URL("../games.config.json", import.meta.url);
  const config = existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : undefined;
  return selectGames(registry, config);
}
