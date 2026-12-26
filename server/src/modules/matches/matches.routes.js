import { Router } from "express";
import { formatOvers, runRate } from "../../engine/scorecard.js";
import { Ball } from "./ball.model.js";
import { nextOpenOver } from "../../engine/predictions.js";
import { predictionRoutes } from "../predictions/predictions.routes.js";

function summary(match) {
  const { state } = match;
  const innings = state.innings[state.currentInnings - 1];
  return {
    id: match.matchId,
    status: "live",
    teams: state.teams.map((team) => team.name),
    run: match.run,
    lastSeq: match.lastSeq,
    innings: state.currentInnings,
    battingTeam: innings.battingTeam,
    runs: innings.runs,
    wickets: innings.wickets,
    overs: formatOvers(innings.legalBalls),
    runRate: runRate(innings.runs, innings.legalBalls),
    target: state.target,
    result: state.result,
    nextOver: nextOpenOver(match.currentState),
  };
}

export function matchRoutes({ matches, guards }) {
  const router = Router();

  router.param("id", (req, res, next, id) => {
    req.match = matches.find((match) => match.matchId === id);
    if (!req.match) return res.status(404).json({ error: "Match not found" });
    next();
  });

  router.get("/", (req, res) => {
    res.json({ matches: matches.map(summary) });
  });

  router.get("/:id/balls", async (req, res) => {
    const since = Number(req.query.since ?? 0);
    if (!Number.isInteger(since) || since < 0) {
      return res
        .status(400)
        .json({ error: "since must be a whole number, 0 or more" });
    }

    const balls = await Ball.find(
      { matchId: req.match.matchId, seq: { $gt: since } },
      { _id: 0 },
    )
      .sort({ seq: 1 })
      .lean();
    res.json({ balls });
  });
      router.use("/:id/predictions", predictionRoutes({ guards }));
      router.post(
        "/:id/simulate",
        guards.requireUser,
        guards.requireAdmin,
        async (req, res) => {
          const ball = await req.match.deliver();
          res.status(201).json({ ball });
        },
      );

  return router;
}
