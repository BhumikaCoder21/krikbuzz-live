import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";
import { matchRoutes } from "./modules/matches/matches.routes.js";

export function createApp({ matches = [] } = {})  {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/matches", matchRoutes(matches));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
