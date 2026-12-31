import type { GameStorage } from "../../platform/storage/validation.ts";

export type Path = readonly string[];
export type Routes = (path: Path) => string[];
export type Story = {
  act: (path: Path) => number;
  routes: Routes;
  endings: string[];
};

export function storyStorage(story: Story): GameStorage {
  return {
    run({ path }) {
      if (!Array.isArray(path) || !path.length) return false;
      const previous: string[] = [];
      for (const step of path) {
        if (
          !story.routes(previous).includes(step) ||
          story.endings.includes(step)
        )
          return false;
        previous.push(step);
      }
      return true;
    },
    records: (value) =>
      Array.isArray(value) &&
      new Set(value).size === value.length &&
      value.every((step) => story.endings.includes(step)),
  };
}
