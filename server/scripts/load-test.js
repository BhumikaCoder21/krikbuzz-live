import { WebSocket } from "ws";

const FANS = 50;
const WATCH_MS = 30_000;
const OFFLINE_MS = 8_000;
const LIMIT_MS = 1_000;

const site = process.argv[2] ?? "http://localhost:4000";
const wsUrl = `${site.replace(/\/$/, "").replace(/^http/, "ws")}/ws?matchId=demo`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function connect(url, onBall) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.on("message", (data) => {
      const message = JSON.parse(data);
      if (message.type === "ball") onBall(message);
    });
    socket.on("open", () => resolve(socket));
    socket.on("error", reject);
  });
}

async function testFanOut() {
  const arrivals = new Map(); 
  let watching = false;

  const record = ({ seq }) => {
    if (watching && !arrivals.has(seq)) arrivals.set(seq, []);
    arrivals.get(seq)?.push(Date.now());
  };
  const sockets = await Promise.all(
    Array.from({ length: FANS }, () => connect(wsUrl, record)),
  );
  console.log(
    `${FANS} fans connected. Watching for ${WATCH_MS / 1000} seconds...`,
  );

  await wait(LIMIT_MS);
  watching = true;
  await wait(WATCH_MS);
  watching = false; 
  await wait(LIMIT_MS);
  sockets.forEach((socket) => socket.close());

  const times = [...arrivals.values()];
  const gaps = times.map((list) => Math.max(...list) - Math.min(...list));
  const slowest = Math.max(...gaps);
  const everyoneGotAll = times.every((list) => list.length === FANS);

  console.log(`Balls: ${times.length}`);
  console.log(`Every fan got every ball: ${everyoneGotAll ? "yes" : "NO"}`);
  console.log(`Slowest gap between first and last fan: ${slowest} ms`);
  return times.length > 0 && everyoneGotAll && slowest < LIMIT_MS;
}

async function testReconnect() {
  const seqs = [];
  const record = ({ seq }) => seqs.push(seq);

  const first = await connect(wsUrl, record);
  while (seqs.length === 0) await wait(100);
  first.terminate(); // drop the line suddenly, like a lost network
  const lastSeen = seqs.at(-1);

  await wait(OFFLINE_MS);
  const second = await connect(`${wsUrl}&since=${lastSeen}`, record);
  await wait(OFFLINE_MS);
  second.close();

  const noGaps = seqs.every((seq, i) => i === 0 || seq === seqs[i - 1] + 1);
  console.log(
    `Reconnect: left at ${lastSeen}, received ${seqs.slice(1).join(", ")}`,
  );
  console.log(`No ball missed or repeated: ${noGaps ? "yes" : "NO"}`);
  return seqs.length > 1 && noGaps;
}

console.log(`Testing ${wsUrl}`);
const results = [await testFanOut(), await testReconnect()];
const passed = results.every(Boolean);
console.log(passed ? "PASSED" : "FAILED");
process.exit(passed ? 0 : 1);
