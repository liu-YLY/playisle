import { catalog } from "./src/catalog.ts";
export default {
  appType: "mpa",
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "credits/index.html",
        ...catalog.map((game) => "play/" + game.id + "/index.html"),
      ],
    },
  },
};
