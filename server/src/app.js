import express from "express";
import { fileURLToPath } from "node:url";
import { errorHandler, notFound } from "./middleware/errors.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { matchRoutes } from "./modules/matches/matches.routes.js";
import { createGuards } from "./middleware/auth.js";

const WEBSITE = fileURLToPath(new URL("../../client/dist", import.meta.url));
export function createApp({ matches = [], jwtSecret } = {}) {
  const app = express();
  const guards = createGuards(jwtSecret);

  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes({ jwtSecret }));
  app.use("/api/matches", matchRoutes({ matches, guards }));
  app.use(express.static(WEBSITE));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
