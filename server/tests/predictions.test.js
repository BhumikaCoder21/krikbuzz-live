import { describe, expect, it } from "vitest";
import {
  bucketFor,
  isOverOpen,
  nextOpenOver,
  pointsFor,
} from "../src/engine/predictions.js";
import { applyBall, createMatch } from "../src/engine/scorecard.js";
import { teamsForRun } from "../src/engine/teams.js";

const dot = { bowler: "X", batRuns: 0, extra: null, wicket: null };
const wide = { ...dot, extra: { type: "wide", runs: 1 } };
const play = (inputs) =>
  inputs.reduce(
    (state, input) => applyBall(state, input).state,
    createMatch(teamsForRun(1)),
  );
const dots = (count) => Array(count).fill(dot);

describe("scoring", () => {
  it("puts runs in the right bucket at the edges", () => {
    expect([0, 5, 6, 10, 11, 36].map(bucketFor)).toEqual([
      "0-5",
      "0-5",
      "6-10",
      "6-10",
      "11+",
      "11+",
    ]);
  });

  it("gives 10, 3 or 0 points", () => {
    expect(pointsFor("6-10", "6-10")).toBe(10);
    expect(pointsFor("0-5", "6-10")).toBe(3);
    expect(pointsFor("11+", "6-10")).toBe(3);
    expect(pointsFor("0-5", "11+")).toBe(0);
  });
});

describe("locking", () => {
  it("keeps over 1 open until its first ball", () => {
    expect(isOverOpen(play([]), 1, 1)).toBe(true);
    expect(isOverOpen(play([dot]), 1, 1)).toBe(false);
    expect(isOverOpen(play([dot]), 1, 2)).toBe(true);
  });

  it("locks an over when it starts with a wide", () => {
    expect(isOverOpen(play([...dots(6)]), 1, 2)).toBe(true);
    expect(isOverOpen(play([...dots(6), wide]), 1, 2)).toBe(false);
  });

  it("locks the first innings once the second begins", () => {
    const state = play(dots(120));
    expect(isOverOpen(state, 1, 20)).toBe(false);
    expect(isOverOpen(state, 2, 1)).toBe(true);
  });

  it("finds the next over fans can predict", () => {
    expect(nextOpenOver(play([]))).toEqual({ innings: 1, over: 1 });
    expect(nextOpenOver(play([dot]))).toEqual({ innings: 1, over: 2 });
    expect(nextOpenOver(play(dots(115)))).toEqual({ innings: 2, over: 1 });
  });
});
