import { describe, expect, it } from "vitest";
import {
  applyBall,
  createMatch,
  formatOvers,
  runRate,
} from "../src/engine/scorecard.js";

const team = (name) => ({
  name,
  players: Array.from({ length: 11 }, (_, i) => `${name}${i + 1}`),
});
const newMatch = () => createMatch([team("A"), team("B")]);

const runs = (batRuns) => ({
  bowler: "B11",
  batRuns,
  extra: null,
  wicket: null,
});
const extra = (type, count, batRuns = 0) => ({
  bowler: "B11",
  batRuns,
  extra: { type, runs: count },
  wicket: null,
});
const out = (kind = "bowled") => ({
  bowler: "B11",
  batRuns: 0,
  extra: null,
  wicket: { kind },
});

const play = (state, inputs) =>
  inputs.reduce((current, input) => applyBall(current, input).state, state);
const repeat = (input, times) => Array(times).fill(input);

describe("overs and run rate", () => {
  it("formats legal balls as overs", () => {
    expect(formatOvers(87)).toBe("14.3");
  });

  it("treats 14.3 overs as 14.5 when working out run rate", () => {
    expect(runRate(145, 87)).toBe(10);
    expect(runRate(0, 0)).toBe(0);
  });
});

describe("applyBall", () => {
  it("adds runs and changes strike on an odd run", () => {
    const innings = play(newMatch(), [runs(1)]).innings[0];
    expect(innings).toMatchObject({ runs: 1, legalBalls: 1, striker: "A2" });
    expect(innings.batters.A1).toMatchObject({ runs: 1, balls: 1 });
  });

  it("does not count a wide as a legal ball or a ball faced", () => {
    const innings = play(newMatch(), [extra("wide", 1)]).innings[0];
    expect(innings).toMatchObject({
      runs: 1,
      extras: 1,
      legalBalls: 0,
      striker: "A1",
    });
    expect(innings.batters.A1.balls).toBe(0);
  });

  it("gives the batter runs hit off a no-ball", () => {
    const innings = play(newMatch(), [extra("noball", 1, 4)]).innings[0];
    expect(innings).toMatchObject({ runs: 5, extras: 1, legalBalls: 0 });
    expect(innings.batters.A1).toMatchObject({ runs: 4, balls: 1 });
    expect(innings.bowlers.B11.runs).toBe(5);
  });

  it("does not charge leg byes to the bowler", () => {
    const innings = play(newMatch(), [extra("legbye", 1)]).innings[0];
    expect(innings).toMatchObject({ runs: 1, legalBalls: 1, striker: "A2" });
    expect(innings.bowlers.B11.runs).toBe(0);
  });

  it("needs six legal balls to finish an over, then changes strike", () => {
    const state = play(newMatch(), [extra("wide", 1), ...repeat(runs(0), 5)]);
    expect(state.innings[0].legalBalls).toBe(5);
    const result = applyBall(state, runs(2));
    expect(result.ball).toMatchObject({
      over: 1,
      overComplete: true,
      overRuns: 3,
    });
    expect(result.state.innings[0]).toMatchObject({
      overRuns: 0,
      striker: "A2",
    });
  });

  it("brings in the next batter and credits the bowler", () => {
    const innings = play(newMatch(), [out()]).innings[0];
    expect(innings).toMatchObject({ wickets: 1, striker: "A3" });
    expect(innings.bowlers.B11.wickets).toBe(1);
  });

  it("does not credit the bowler with a run out", () => {
    const innings = play(newMatch(), [out("run out")]).innings[0];
    expect(innings.wickets).toBe(1);
    expect(innings.bowlers.B11.wickets).toBe(0);
  });

  it("never changes the state it was given", () => {
    const state = newMatch();
    applyBall(state, runs(4));
    expect(state).toEqual(newMatch());
  });
});

describe("innings and result", () => {
  it("starts the second innings after 10 wickets", () => {
    const state = play(newMatch(), [runs(4), ...repeat(out(), 10)]);
    expect(state).toMatchObject({
      currentInnings: 2,
      target: 5,
      status: "live",
    });
  });

  it("starts the second innings after 120 legal balls", () => {
    const state = play(newMatch(), repeat(runs(1), 120));
    expect(state).toMatchObject({ currentInnings: 2, target: 121 });
  });

  it("ends the match as soon as the target is reached", () => {
    const state = play(newMatch(), [runs(4), ...repeat(out(), 10), runs(6)]);
    expect(state).toMatchObject({
      status: "complete",
      result: "B won by 10 wickets",
    });
    expect(() => applyBall(state, runs(1))).toThrow("already complete");
  });

  it("handles a win by runs and a tie", () => {
    const first = [runs(4), ...repeat(out(), 10)];
    expect(play(newMatch(), [...first, ...repeat(out(), 10)]).result).toBe(
      "A won by 4 runs",
    );
    expect(
      play(newMatch(), [...first, runs(4), ...repeat(out(), 10)]).result,
    ).toBe("Match tied");
  });
});
