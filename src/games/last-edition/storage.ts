import { type Story, storyStorage } from "../../shared/story/path.ts";

export const story: Story = {
  act: (path) => (path.length < 5 ? 0 : path.length < 10 ? 1 : 2),
  endings: ["names", "system", "reprint", "silence"],
  routes(path) {
    const has = (id: string) => path.includes(id);
    const next: string[] = [];
    if (path.length < 4) {
      next.push("proof", "ticket", "door", "clock");
      if (has("proof")) next.push("rubbing");
      if (has("ticket")) next.push("payroll");
      if (has("door") || has("clock")) next.push("bell");
    } else if (path.length === 4) {
      return ["protect", "broadcast"];
    } else if (path.length < 9) {
      next.push("foreman", "porter", "editor", "child");
      if (has("protect") && has("child")) next.push("ledger");
      if (has("broadcast") && has("porter")) next.push("witness");
      if (has("foreman") && (has("bell") || has("clock"))) next.push("alibi");
      if (has("editor") && (has("rubbing") || has("payroll")))
        next.push("order");
    } else if (path.length === 9) {
      return ["blame", "question", "missing"];
    } else if (path.length < 12) {
      next.push("appeal", "press", "censor");
      if (has("question") && has("order")) next.push("receipt");
      if (has("missing") && (has("ledger") || has("witness")))
        next.push("roll");
      if (has("alibi") && !has("blame")) next.push("apology");
    } else {
      if (has("roll") && has("appeal")) next.push("names");
      if (has("receipt") && (has("apology") || has("press")))
        next.push("system");
      if (has("press") || has("appeal")) next.push("reprint");
      next.push("silence");
    }
    return next.filter((id) => !has(id));
  },
};
export const storage = storyStorage(story);
