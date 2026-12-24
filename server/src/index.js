import { createServer } from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { connectDb } from "./db/connect.js";
import { MatchRunner } from "./modules/matches/matchRunner.js";
import { createHub } from "./realtime/hub.js";

await connectDb(config.mongoUri);

const demoMatch = new MatchRunner({
  matchId: "demo",
  onBall: (ball) => hub.broadcast(ball),
});
const matches = [demoMatch];

const server = createServer(
  createApp({ matches, jwtSecret: config.jwtSecret }),
);
const hub = createHub({ server, matches });

await demoMatch.start();
server.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});

process.on("SIGTERM", async () => {
  await demoMatch.stop();
  process.exit(0);
});
