import { mkdirSync, writeFileSync } from "node:fs";
import { analyze, normalCandidate } from "../src/games/gomoku/analysis.ts";
import { binCount, oddsBin } from "../src/games/gomoku/odds-bins.ts";
import {
  cells,
  choose,
  forbidden,
  line,
  side,
} from "../src/games/gomoku/rules.ts";

const samplesPerRule = 750;
let seed = 32452843;
function pick(limit) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * limit);
}
function winner(moves) {
  return line(cells(moves), moves.at(-1)) ? 1 + ((moves.length - 1) % 2) : 0;
}
function finish(moves, restricted, limit = side * side) {
  const path = [...moves];
  let won = winner(path);
  while (!won && path.length < limit) {
    const move = choose(path, "normal", path.length % 2 === 0, restricted);
    if (move === -1) break;
    path.push(move);
    won = winner(path);
  }
  return { path, won };
}
function randomPosition(restricted) {
  const moves = [];
  const opening = pick(5) === 0;
  const length = opening ? pick(5) : 5 + pick(9);
  while (moves.length < length) {
    const point = 3 + pick(9) + (3 + pick(9)) * side;
    if (moves.includes(point)) continue;
    if (restricted && moves.length % 2 === 0 && forbidden(cells(moves), point))
      continue;
    moves.push(point);
    if (winner(moves)) return null;
  }
  const { path, won } = finish(
    moves,
    restricted,
    opening ? length : length + pick(23),
  );
  return won || path.length < length ? null : path;
}
function sample(restricted) {
  const train = [[], []];
  const test = [[], []];
  const openings = new Set();
  for (let i = 0; i < samplesPerRule;) {
    const moves = randomPosition(restricted);
    if (!moves) continue;
    const key = cells(moves).join("") + ":" + (moves.length % 2);
    if (openings.has(key)) continue;
    openings.add(key);
    const first = moves.length % 2 === 0;
    const candidates = analyze(moves, restricted);
    if (!candidates.length) continue;
    const turns = (i % 5 === 0 ? test : train)[first ? 0 : 1];
    const normal = normalCandidate(moves, restricted, candidates);
    const evaluated =
      normal && !candidates.includes(normal)
        ? [...candidates, normal]
        : candidates;
    for (const { p, score, reason } of evaluated) {
      if (["win", "loss", "draw"].includes(reason)) continue;
      const { won } = finish([...moves, p], restricted);
      turns.push([
        oddsBin(score),
        Number(won === (first ? 1 : 2)),
        Number(!won),
        p === normal?.p,
      ]);
    }
    i++;
  }
  return { train, test };
}
function fit(train) {
  const baseline = train.reduce((sum, [, win]) => sum + win, 0) / train.length;
  const bins = Array.from({ length: binCount }, () => ({
    count: 0,
    wins: 0,
    draws: 0,
  }));
  for (const [i, win, draw] of train) {
    bins[i].count++;
    bins[i].wins += win;
    bins[i].draws += draw;
  }
  const blocks = [];
  bins.forEach(({ count, wins }, i) => {
    blocks.push({
      from: i,
      to: i,
      total: count + 5,
      wins: wins + 5 * baseline,
    });
    while (blocks.length > 1) {
      const b = blocks.at(-1),
        a = blocks.at(-2);
      if (a.wins / a.total <= b.wins / b.total) break;
      blocks.splice(-2, 2, {
        from: a.from,
        to: b.to,
        wins: a.wins + b.wins,
        total: a.total + b.total,
      });
    }
  });
  const rates = blocks.flatMap(({ from, to, wins, total }) =>
    Array(to - from + 1).fill(
      Math.max(5, Math.min(95, Math.round((wins * 20) / total) * 5)),
    ),
  );
  const drawn = train.reduce((sum, [, , draw]) => sum + draw, 0) / train.length;
  const draws = bins.map(({ draws, count }, i) =>
    Math.min(
      100 - rates[i],
      Math.round((100 * (draws + drawn * 5)) / (count + 5)),
    ),
  );
  return { rates, draws, baseline, counts: bins.map(({ count }) => count) };
}
const model = [];
const report = [];
for (const restricted of [false, true]) {
  const { train, test } = sample(restricted);
  train.forEach((values, color) => {
    const { rates, draws, baseline, counts } = fit(values);
    const validation = test[color];
    const meanError = (group, prediction) =>
      group.reduce((sum, [i, win]) => sum + (prediction(i) - win) ** 2, 0) /
      group.length;
    const policyTest = validation.filter((sample) => sample[3]);
    const policyTrain = values.filter((sample) => sample[3]);
    const policyBaseline =
      policyTrain.reduce((sum, [, win]) => sum + win, 0) / policyTrain.length;
    model.push({ rates, draws, counts });
    report.push({
      restricted,
      color: color + 1,
      train: values.length,
      heldOut: validation.length,
      brier: Number(meanError(validation, (i) => rates[i] / 100).toFixed(4)),
      baseline: Number(meanError(validation, () => baseline).toFixed(4)),
      policyHeldOut: policyTest.length,
      policyBrier: Number(
        meanError(policyTest, (i) => rates[i] / 100).toFixed(4),
      ),
      policyBaseline: Number(
        meanError(policyTest, () => policyBaseline).toFixed(4),
      ),
    });
  });
}
const output = new URL("../src/games/gomoku/odds-data.json", import.meta.url);
mkdirSync(new URL(".", output), { recursive: true });
writeFileSync(output, JSON.stringify({ model, report }, null, 2) + "\n");
console.table(report);
