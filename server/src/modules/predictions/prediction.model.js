import mongoose from "mongoose";
import { BUCKETS } from "../../engine/predictions.js";

const predictionSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    run: { type: Number, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    bucket: { type: String, enum: BUCKETS, required: true },
    points: { type: Number, default: null }, // null until the over is finished
  },
  { timestamps: true, versionKey: false },
);


predictionSchema.index(
  { matchId: 1, run: 1, innings: 1, over: 1, userId: 1 },
  { unique: true },
);

export const Prediction = mongoose.model("Prediction", predictionSchema);
