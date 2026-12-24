import { describe, expect, it } from "vitest";
import { applyBall, createMatch } from "../src/engine/scorecard.js";
import { nextDelivery } from "../src/engine/simulator.js";
import { teamsForRun } from "../src/engine/teams.js";

function playFullMatch(run) {
  let state = createMatch(teamsForRun(run));
  const balls = [];
  while (state.status === "live") {
    const result = applyBall(state, nextDelivery(state));
    state = result.state;
    balls.push(result.ball);
  }
  return { state, balls };
}

describe("simulator", () => {
  it("always plays a match to a result", () => {
    for (let run = 1; run <= 50; run += 1) {
      const { state } = playFullMatch(run);
      expect(state.innings).toHaveLength(2);
      expect(state.result).toMatch(/won by|tied/);
    }
  });

  it("never lets a bowler bowl more than four overs", () => {
    const { state } = playFullMatch(1);
    for (const innings of state.innings) {
      for (const bowler of Object.values(innings.bowlers)) {
        expect(bowler.legalBalls).toBeLessThanOrEqual(24);
      }
    }
  });

  it("rebuilds the same scorecard from its balls", () => {
    const { state, balls } = playFullMatch(2);
    const rebuilt = balls.reduce(
      (current, ball) => applyBall(current, ball).state,
      createMatch(teamsForRun(2)),
    );
    expect(rebuilt).toEqual(state);
  });

  it("swaps which team bats first", () => {
    expect(teamsForRun(1)[0].name).toBe(teamsForRun(2)[1].name);
  });
});
