import { useEffect, useState } from "react";

const BALLS_TO_SHOW = 60;
const RECENT_BALLS = 30;
const MAX_RETRY_MS = 10_000;

function addBall(balls, ball) {
  if (ball.seq <= (balls.at(-1)?.seq ?? 0)) return balls; // already shown
  return [...balls, ball].slice(-BALLS_TO_SHOW);
}


export function useLiveMatch(matchId) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let socket;
    let retryTimer;
    let stopped = false;
    let failures = 0;
    let lastSeq = null;
    let current = null;

    async function loadMatch() {
      const res = await fetch("/api/matches");
      if (!res.ok) throw new Error("Could not load the match");
      const { matches } = await res.json();
      current = matches.find((item) => item.id === matchId);
      if (!current) throw new Error("Match not found");
      if (!stopped) setMatch(current);
    }

    function handleMessage(event) {
      const message = JSON.parse(event.data);
      if (message.type !== "ball") return;
      lastSeq = message.seq;
      setBalls((balls) => addBall(balls, message));

      const isNewInnings =
        message.run !== current.run || message.innings > current.innings;
      if (isNewInnings) loadMatch().catch(() => {});
    }

    async function connect() {
      try {
        await loadMatch();
      } catch {
        return retry();
      }
      if (stopped) return;

      lastSeq ??= Math.max(0, current.lastSeq - RECENT_BALLS);
      const scheme = location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(
        `${scheme}://${location.host}/ws?matchId=${matchId}&since=${lastSeq}`,
      );
      socket.onmessage = handleMessage;
      socket.onclose = retry;
      socket.onopen = () => {
        failures = 0;
        setStatus("live");
      };
    }

   
    function retry() {
      if (stopped) return;
      setStatus("reconnecting");
      const delay = Math.min(1000 * 2 ** failures, MAX_RETRY_MS);
      failures += 1;
      retryTimer = setTimeout(connect, delay);
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      socket?.close();
    };
  }, [matchId]);

  return { match, balls, status };
}
