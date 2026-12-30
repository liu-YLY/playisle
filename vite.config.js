import { catalog } from "./src/platform/catalog.ts";
export default ({ mode }) => ({
  base: mode === "pages" ? "/playisle/" : "/",
  appType: "mpa",
  build: {
    outDir: mode === "pages" ? "dist-pages" : "dist",
    rollupOptions: {
      input: [
        "index.html",
        "credits/index.html",
        "stats/index.html",
        ...catalog.map((game) => "play/" + game.id + "/index.html"),
      ],
    },
  },
});
