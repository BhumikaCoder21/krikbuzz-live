import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    seq: { type: Number, required: true },
    run: { type: Number, required: true },
    innings: Number,
    over: Number,
    ballInOver: Number,
    batter: String,
    bowler: String,
    batRuns: Number,
    extra: { type: Object, default: null },
    wicket: { type: Object, default: null },
    legal: Boolean,
    totalRuns: Number,
    overRuns: Number,
    overComplete: Boolean,
    inningsComplete: Boolean,
    score: Object,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, run: 1 });

export const Ball = mongoose.model("Ball", ballSchema);
