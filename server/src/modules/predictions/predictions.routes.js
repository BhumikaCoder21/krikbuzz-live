import { Router } from "express";
import { z } from "zod";
import {
  BUCKETS,
  isOverOpen,
  OVERS_PER_INNINGS,
} from "../../engine/predictions.js";
import { Prediction } from "./prediction.model.js";

const DUPLICATE_KEY = 11000;

const predictionSchema = z.object({
  innings: z.int("innings must be 1 or 2").min(1).max(2),
  over: z
    .int(`over must be from 1 to ${OVERS_PER_INNINGS}`)
    .min(1)
    .max(OVERS_PER_INNINGS),
  bucket: z.enum(BUCKETS, `bucket must be one of: ${BUCKETS.join(", ")}`),
});

const toPublic = ({ innings, over, bucket, points }) => ({
  innings,
  over,
  bucket,
  points,
});

export function predictionRoutes({ guards }) {
  const router = Router();
  router.use(guards.requireUser);

 
  router.get("/", async (req, res) => {
    const { matchId, currentRun } = req.match;
    const mine = await Prediction.find({
      matchId,
      run: currentRun,
      userId: req.user.id,
    })
      .sort({ innings: 1, over: 1 })
      .lean();
    res.json({ predictions: mine.map(toPublic) });
  });

  router.post("/", async (req, res) => {
    const { innings, over, bucket } = predictionSchema.parse(req.body);
    const { matchId, currentRun, currentState } = req.match;

    if (!isOverOpen(currentState, innings, over)) {
      return res
        .status(409)
        .json({ error: "Predictions for this over are closed" });
    }

    try {
      const prediction = await Prediction.create({
        matchId,
        run: currentRun,
        userId: req.user.id,
        innings,
        over,
        bucket,
      });
      res.status(201).json({ prediction: toPublic(prediction) });
    } catch (err) {
      if (err.code !== DUPLICATE_KEY) throw err;
      res.status(409).json({ error: "You have already predicted this over" });
    }
  });

  return router;
}
