export const BALLS_PER_OVER = 6;
export const MAX_LEGAL_BALLS = 120;
export const MAX_WICKETS = 10;

export function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / BALLS_PER_OVER)}.${legalBalls % BALLS_PER_OVER}`;
}

export function runRate(runs, legalBalls) {
  if (legalBalls === 0) return 0;
  return Number(((runs * BALLS_PER_OVER) / legalBalls).toFixed(2));
}

const newBatter = () => ({ runs: 0, balls: 0, fours: 0, sixes: 0, out: null });
const newBowler = () => ({ legalBalls: 0, runs: 0, wickets: 0 });

function createInnings(battingTeam, bowlingTeam) {
  const [striker, nonStriker] = battingTeam.players;
  return {
    battingTeam: battingTeam.name,
    bowlingTeam: bowlingTeam.name,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: 0,
    overRuns: 0,
    striker,
    nonStriker,
    batters: { [striker]: newBatter(), [nonStriker]: newBatter() },
    bowlers: {},
  };
}

export function createMatch(teams) {
  return {
    teams,
    status: "live",
    currentInnings: 1,
    innings: [createInnings(teams[0], teams[1])],
    target: null,
    result: null,
  };
}

function swapStrike(innings) {
  [innings.striker, innings.nonStriker] = [innings.nonStriker, innings.striker];
}

function runsRan(batRuns, extra) {
  if (extra?.type === "wide") return extra.runs - 1;
  if (extra?.type === "bye" || extra?.type === "legbye") return extra.runs;
  return batRuns;
}

function matchResult(state) {
  const [first, second] = state.innings;
  if (second.runs >= state.target) {
    return `${second.battingTeam} won by ${MAX_WICKETS - second.wickets} wickets`;
  }
  if (second.runs === first.runs) return "Match tied";
  return `${first.battingTeam} won by ${first.runs - second.runs} runs`;
}

export function applyBall(state, input) {
  if (state.status !== "live") throw new Error("Match is already complete");

  const { bowler: bowlerName, batRuns, extra, wicket } = input;
  const next = structuredClone(state);
  const innings = next.innings[next.currentInnings - 1];
  const batterName = innings.striker;
  const batter = innings.batters[batterName];
  const bowler = (innings.bowlers[bowlerName] ??= newBowler());

  const isWide = extra?.type === "wide";
  const legal = !isWide && extra?.type !== "noball";
  const extraRuns = extra?.runs ?? 0;
  const totalRuns = batRuns + extraRuns;
  const over = Math.floor(innings.legalBalls / BALLS_PER_OVER) + 1;
  const ballInOver = (innings.legalBalls % BALLS_PER_OVER) + 1;

  innings.runs += totalRuns;
  innings.extras += extraRuns;
  innings.overRuns += totalRuns;
  if (legal) innings.legalBalls += 1;

  batter.runs += batRuns;
  if (!isWide) batter.balls += 1;
  if (batRuns === 4) batter.fours += 1;
  if (batRuns === 6) batter.sixes += 1;

  const isBye = extra?.type === "bye" || extra?.type === "legbye";
  bowler.runs += isBye ? 0 : totalRuns;
  if (legal) bowler.legalBalls += 1;

  if (runsRan(batRuns, extra) % 2 === 1) swapStrike(innings);

  if (wicket) {
    innings.wickets += 1;
    batter.out = wicket.kind;
    if (wicket.kind !== "run out") bowler.wickets += 1;
    if (innings.wickets < MAX_WICKETS) {
      const battingTeam = next.teams[next.currentInnings - 1];
      const newName = battingTeam.players[innings.wickets + 1];
      innings.batters[newName] = newBatter();
      innings.striker = newName;
    }
  }

  const overComplete = legal && innings.legalBalls % BALLS_PER_OVER === 0;
  const inningsComplete =
    innings.wickets === MAX_WICKETS ||
    innings.legalBalls === MAX_LEGAL_BALLS ||
    (next.target !== null && innings.runs >= next.target);

  const ball = {
    innings: next.currentInnings,
    over,
    ballInOver,
    batter: batterName,
    bowler: bowlerName,
    batRuns,
    extra,
    wicket,
    legal,
    totalRuns,
    overRuns: innings.overRuns,
    overComplete,
    inningsComplete,
    score: {
      runs: innings.runs,
      wickets: innings.wickets,
      overs: formatOvers(innings.legalBalls),
      runRate: runRate(innings.runs, innings.legalBalls),
    },
  };

  if (overComplete) {
    innings.overRuns = 0;
    swapStrike(innings);
  }

  if (inningsComplete && next.currentInnings === 1) {
    next.target = innings.runs + 1;
    next.currentInnings = 2;
    next.innings.push(createInnings(next.teams[1], next.teams[0]));
  } else if (inningsComplete) {
    next.status = "complete";
    next.result = matchResult(next);
  }

  return { state: next, ball };
}
