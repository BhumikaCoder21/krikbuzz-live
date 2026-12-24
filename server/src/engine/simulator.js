import { BALLS_PER_OVER } from "./scorecard.js";

const hit = (batRuns) => ({ batRuns, extra: null, wicket: null });
const extra = (type, runs, batRuns = 0) => ({
  batRuns,
  extra: { type, runs },
  wicket: null,
});
const out = (kind) => ({ batRuns: 0, extra: null, wicket: { kind } });

const OUTCOMES = [
  [330, hit(0)],
  [360, hit(1)],
  [80, hit(2)],
  [10, hit(3)],
  [105, hit(4)],
  [45, hit(6)],
  [25, extra("wide", 1)],
  [2, extra("wide", 5)],
  [3, extra("noball", 1)],
  [2, extra("noball", 1, 4)],
  [10, extra("legbye", 1)],
  [3, extra("bye", 1)],
  [28, out("caught")],
  [12, out("bowled")],
  [6, out("lbw")],
  [4, out("run out")],
];
const TOTAL_WEIGHT = OUTCOMES.reduce((sum, [weight]) => sum + weight, 0);

function pickOutcome(random) {
  let ticket = random() * TOTAL_WEIGHT;
  for (const [weight, outcome] of OUTCOMES) {
    ticket -= weight;
    if (ticket < 0) return outcome;
  }
  return OUTCOMES[0][1];
}


function pickBowler(state) {
  const bowlingTeam = state.teams[state.currentInnings === 1 ? 1 : 0];
  const { legalBalls } = state.innings[state.currentInnings - 1];
  const oversDone = Math.floor(legalBalls / BALLS_PER_OVER);
  return bowlingTeam.players[6 + (oversDone % 5)];
}

export function nextDelivery(state, random = Math.random) {
  return { bowler: pickBowler(state), ...pickOutcome(random) };
}
