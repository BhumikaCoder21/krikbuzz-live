import { ZodError } from "zod";
export function notFound(req, res) {
  res.status(404).json({ error: "Not found" });
}

export function errorHandler(err, req, res, next) {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: err.issues[0].message });
    }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? "Something went wrong" : err.message,
  });
}
