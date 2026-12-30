import { count, type GameStorage } from "../../platform/storage/validation.ts";

export const storage: GameStorage = {
  run: (d) =>
    count(d.wave) &&
    d.wave >= 1 &&
    d.wave <= 5 &&
    count(d.lives) &&
    d.lives >= 1 &&
    d.lives <= 3 &&
    count(d.score) &&
    d.score % 100 === 0 &&
    d.score <= (d.wave - 1) * 2300,
};
