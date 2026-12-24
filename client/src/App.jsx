import { Scoreboard } from "./components/Scoreboard.jsx";
import { useLiveMatch } from "./hooks/useLiveMatch.js";

const STATUS_TEXT = {
  loading: "Connecting…",
  live: "Live",
  reconnecting: "Reconnecting…",
};

export default function App() {
  const { match, balls, status } = useLiveMatch("demo");

  return (
    <div className="min-h-dvh bg-stone-100 text-stone-900">
      <main className="mx-auto max-w-xl p-4">
        <header className="flex items-center justify-between py-3">
          <h1 className="text-xl font-bold">Krikbuzz Live</h1>
          <p
            role="status"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${status === "live" ? "bg-red-600" : "bg-stone-400"}`}
            />
            {STATUS_TEXT[status]}
          </p>
        </header>

        {match ? (
          <Scoreboard match={match} balls={balls} />
        ) : (
          <p className="rounded-2xl bg-white p-6">
            {status === "loading"
              ? "Loading the match…"
              : "Can't reach the match. Trying again…"}
          </p>
        )}
      </main>
    </div>
  );
}
