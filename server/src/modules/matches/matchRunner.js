import { applyBall, createMatch } from "../../engine/scorecard.js";
import { nextDelivery } from "../../engine/simulator.js";
import { teamsForRun } from "../../engine/teams.js";
import { Ball } from "./ball.model.js";

const BALL_INTERVAL_MS = 2500;
const RUNS_TO_KEEP = 15;
const DUPLICATE_KEY = 11000;

export class MatchRunner {
  constructor({ matchId, onBall = () => {} }) {
    this.matchId = matchId;
    this.onBall = onBall;
    this.queue = Promise.resolve();
    this.stopped = false;
  }

  async start() {
    await Ball.init();
    await this.restore();
    this.scheduleNext(0);
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    return this.queue;
  }

  async restore() {
    const { matchId } = this;
    const last = await Ball.findOne({ matchId }).sort({ seq: -1 }).lean();
    this.lastSeq = last?.seq ?? 0;
    this.run = last?.run ?? 1;

    const balls = last
      ? await Ball.find({ matchId, run: this.run }).sort({ seq: 1 }).lean()
      : [];
    this.state = balls.reduce(
      (state, ball) => applyBall(state, ball).state,
      createMatch(teamsForRun(this.run)),
    );
    console.log(
      `Match "${matchId}" ready: run ${this.run}, last seq ${this.lastSeq}`,
    );
  }

  
  get currentRun() {
    return this.state.status === "complete" ? this.run + 1 : this.run;
  }

  get currentState() {
    if (this.state.status !== "complete") return this.state;
    return createMatch(teamsForRun(this.currentRun));
  }

  ballsSince(seq) {
    return Ball.find({ matchId: this.matchId, seq: { $gt: seq } }, { _id: 0 })
      .sort({ seq: 1 })
      .lean();
  }

  deliver() {
    const result = this.queue.then(() => this.bowlOne());
    this.queue = result.catch(() => {});
    return result;
  }

  async bowlOne() {
    if (this.state.status === "complete") await this.startNextRun();

    const { state, ball } = applyBall(this.state, nextDelivery(this.state));
    const record = {
      matchId: this.matchId,
      seq: this.lastSeq + 1,
      run: this.run,
      ...ball,
      createdAt: new Date(),
    };

    try {
      await Ball.create(record);
    } catch (err) {
      if (err.code !== DUPLICATE_KEY) throw err;
      return this.catchUp();
    }

    this.state = state;
    this.lastSeq = record.seq;
    this.onBall(record);
    return record;
  }

  async startNextRun() {
    await Ball.deleteMany({
      matchId: this.matchId,
      run: { $lte: this.run + 1 - RUNS_TO_KEEP },
    });
    this.run += 1;
    this.state = createMatch(teamsForRun(this.run));
  }

  async catchUp() {
    const missed = await this.ballsSince(this.lastSeq);
    await this.restore();
    missed.forEach((ball) => this.onBall(ball));
    return missed.at(-1);
  }

  scheduleNext(delay) {
    if (this.stopped) return;
    this.timer = setTimeout(async () => {
      const startedAt = Date.now();
      try {
        await this.deliver();
      } catch (err) {
        console.error("Could not bowl a ball:", err.message);
      }
      this.scheduleNext(
        Math.max(0, BALL_INTERVAL_MS - (Date.now() - startedAt)),
      );
    }, delay);
  }
}
