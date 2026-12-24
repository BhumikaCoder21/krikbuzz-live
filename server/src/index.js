import { createServer } from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { connectDb } from "./db/connect.js";
import { MatchRunner } from "./modules/matches/matchRunner.js";

await connectDb(config.mongoUri);

const demoMatch = new MatchRunner({
  matchId: "demo",
  onBall: (ball) => {
    const { runs, wickets, overs } = ball.score;
    console.log(
      `#${ball.seq} ${ball.bowler} to ${ball.batter}: ${runs}/${wickets} (${overs})`,
    );
  },
});
await demoMatch.start();

const server = createServer(createApp());
server.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});

// Render sends SIGTERM before replacing the server: finish the current ball first.
process.on("SIGTERM", async () => {
  await demoMatch.stop();
  process.exit(0);
});
