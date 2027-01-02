import { registeredGames } from "./src/games/registry.generated.ts";
import { configuredGames } from "./scripts/game-selection.mjs";

export default ({ mode }) => {
  const games = configuredGames(registeredGames);
  return {
    base: mode === "pages" ? "/playisle/" : "/",
    appType: "mpa",
    define: {
      __PLAYISLE_GAME_IDS__: JSON.stringify(games.map(({ id }) => id)),
    },
    build: {
      outDir: mode === "pages" ? "dist-pages" : "dist",
      rollupOptions: {
        input: [
          "index.html",
          "credits/index.html",
          "stats/index.html",
          "preview/lost-property/index.html",
          "preview/closing-time/index.html",
          ...games.map(({ id }) => "play/" + id + "/index.html"),
        ],
      },
    },
  };
};
