const EXTRA_LABELS = { wide: "wd", noball: "nb", bye: "b", legbye: "lb" };

function ballLabel(ball) {
  if (ball.wicket) return "W";
  if (ball.extra) return `${ball.totalRuns}${EXTRA_LABELS[ball.extra.type]}`;
  return String(ball.batRuns);
}

function ballColour(ball) {
  if (ball.wicket) return "bg-red-600 text-white";
  if (ball.batRuns >= 4) return "bg-amber-300 text-emerald-950";
  return "bg-emerald-800 text-emerald-50";
}

function targetText(match, ball) {
  if (ball.innings === 1) return "First innings";
  if (!match.target) return "Second innings"; 
  const needed = match.target - ball.score.runs;
  return needed > 0
    ? `Need ${needed} to win. Target ${match.target}`
    : "Target reached";
}

export function Scoreboard({ match, balls }) {
  const latest = balls.at(-1);


  if (!latest || latest.run !== match.run) {
    return (
      <p className="rounded-2xl bg-emerald-950 p-6 text-emerald-100">
        Match starting…
      </p>
    );
  }

  const { runs, wickets, overs, runRate } = latest.score;
  const [batting, bowling] =
    latest.innings === 1 ? match.teams : [match.teams[1], match.teams[0]];
  const thisOver = balls.filter(
    (ball) =>
      ball.run === latest.run &&
      ball.innings === latest.innings &&
      ball.over === latest.over,
  );

  return (
    <section
      aria-label="Live score"
      className="rounded-2xl bg-emerald-950 p-6 text-emerald-50"
    >
      <h2 className="text-lg font-semibold">{batting}</h2>
      <p className="text-sm text-emerald-300">batting against {bowling}</p>

      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="text-6xl font-bold tabular-nums">
          {runs}/{wickets}
        </p>
        <p className="text-right tabular-nums">
          <span className="block text-xl font-semibold">{overs} overs</span>
          <span className="text-sm text-emerald-300">
            Run rate {runRate.toFixed(2)}
          </span>
        </p>
      </div>
      <p className="mt-3 text-amber-200">{targetText(match, latest)}</p>

      <h3 className="mt-6 text-sm text-emerald-300">
        Over {latest.over}: {latest.bowler} to {latest.batter}
      </h3>
      <ol className="mt-2 flex flex-wrap gap-2">
        {thisOver.map((ball) => (
          <li
            key={ball.seq}
            className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-sm font-semibold ${ballColour(ball)}`}
          >
            {ballLabel(ball)}
          </li>
        ))}
      </ol>
    </section>
  );
}
