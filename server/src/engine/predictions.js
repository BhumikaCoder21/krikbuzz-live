import { BALLS_PER_OVER } from "./scorecard.js";

export const BUCKETS = ["0-5", "6-10", "11+"];
export const OVERS_PER_INNINGS = 20;

export function bucketFor(runs) {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
}


export function pointsFor(predicted, actual) {
  const distance = Math.abs(
    BUCKETS.indexOf(predicted) - BUCKETS.indexOf(actual),
  );
  return [10, 3, 0][distance];
}


function oversStarted({ legalBalls, overRuns }) {
  const ballsIntoOver = legalBalls % BALLS_PER_OVER;
  const underway = ballsIntoOver > 0 || overRuns > 0;
  return Math.floor(legalBalls / BALLS_PER_OVER) + (underway ? 1 : 0);
}

export function isOverOpen(state, innings, over) {
  if (innings !== state.currentInnings) return innings > state.currentInnings;
  return over > oversStarted(state.innings[innings - 1]);
}


export function nextOpenOver(state) {
  const innings = state.currentInnings;
  const over = oversStarted(state.innings[innings - 1]) + 1;
  if (over <= OVERS_PER_INNINGS) return { innings, over };
  return innings === 1 ? { innings: 2, over: 1 } : null;
}
