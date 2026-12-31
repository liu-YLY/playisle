import { type Story, storyStorage } from "../../shared/story/path.ts";

export const story: Story = {
  act: (path) => (path.length < 5 ? 0 : path.length < 10 ? 1 : 2),
  endings: ["garden", "caravan", "archive", "escape"],
  routes(path) {
    const has = (id: string) => path.includes(id);
    const next: string[] = [];
    if (path.length < 4) {
      next.push("pool", "kiln", "nest", "gate");
      if (has("pool") && has("kiln")) next.push("seal");
      if (has("nest")) next.push("rope");
      if (has("gate")) next.push("mirror");
    } else if (path.length === 4) {
      if (has("rope")) next.push("shaft");
      if (has("mirror")) next.push("ridge");
      next.push("crawl");
    } else if (path.length < 9) {
      next.push("drum", "seeds", "cut", "vault");
      if (has("shaft") && has("drum")) next.push("voice");
      if (has("ridge") && has("vault")) next.push("script");
      if (has("crawl") && has("cut")) next.push("roots");
      if (has("seal") && has("cut")) next.push("valve");
      if (has("mirror") && has("drum")) next.push("beam");
    } else if (path.length === 9) {
      return ["fill", "drain"];
    } else if (path.length < 12) {
      next.push("ladder", "mark", "sample");
      if (has("fill") && has("seeds") && (has("valve") || has("roots")))
        next.push("sow");
      if (has("drain") && has("voice")) next.push("guide");
      if (has("script") && (has("drain") || has("beam"))) next.push("copy");
    } else {
      if (has("sow") && has("sample")) next.push("garden");
      if (has("guide") && has("mark")) next.push("caravan");
      if (has("copy") && has("mark")) next.push("archive");
      next.push("escape");
    }
    return next.filter((id) => !has(id));
  },
};
export const storage = storyStorage(story);
