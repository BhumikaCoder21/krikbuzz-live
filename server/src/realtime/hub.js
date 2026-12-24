import { WebSocket, WebSocketServer } from "ws";

const HEARTBEAT_MS = 30_000;
const MAX_UNSENT_BYTES = 5_000_000;

const toMessage = (ball) => JSON.stringify({ type: "ball", ...ball });

export function createHub({ server, matches }) {
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 1024 });
  const rooms = new Map(matches.map((match) => [match.matchId, new Set()]));

  function sendBall(client, ball, message) {
    if (ball.seq <= client.lastSent) return; 
    client.socket.send(message);
    client.lastSent = ball.seq;
  }

  function broadcast(ball) {
    const message = toMessage(ball);
    for (const client of rooms.get(ball.matchId)) {
      if (client.waiting) {
        client.waiting.push(ball);
      } else if (client.socket.bufferedAmount > MAX_UNSENT_BYTES) {
        client.socket.terminate(); 
      } else {
        sendBall(client, ball, message);
      }
    }
  }

  async function join(socket, match, since) {
    const room = rooms.get(match.matchId);
    const client = { socket, lastSent: since, waiting: [] };

    room.add(client);
    socket.on("close", () => room.delete(client));

    const missed = await match.ballsSince(since);
    for (const ball of [...missed, ...client.waiting]) {
      sendBall(client, ball, toMessage(ball));
    }

    client.waiting = null;
  }

  wss.on("connection", (socket, req) => {
    socket.isAlive = true;
    socket.on("pong", () => (socket.isAlive = true));
    socket.on("error", (err) => console.error("WebSocket error:", err.message));

    const { searchParams } = new URL(req.url, "http://localhost");
    const match = matches.find(
      (item) => item.matchId === searchParams.get("matchId"),
    );
    if (!match) return socket.close(1008, "Match not found");

    const since = Number(searchParams.get("since") ?? match.lastSeq);
    if (!Number.isInteger(since) || since < 0)
      return socket.close(1008, "Invalid since");

    // A `since` from the future would block live balls, so cap it.
    join(socket, match, Math.min(since, match.lastSeq)).catch((err) => {
      console.error("Replay failed:", err.message);
      socket.close(1011, "Replay failed");
    });
  });

  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      if (socket.readyState === WebSocket.OPEN) socket.ping();
    }
  }, HEARTBEAT_MS);
  wss.on("close", () => clearInterval(heartbeat));

  return { broadcast };
}
