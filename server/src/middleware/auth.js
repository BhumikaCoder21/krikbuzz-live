import jwt from "jsonwebtoken";
import { User } from "../modules/auth/user.model.js";

function readToken(req, jwtSecret) {
  const [scheme, token] = (req.get("Authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) return null;
  try {
    return jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });
  } catch {
    return null; 
  }
}

export function createGuards(jwtSecret) {
  async function requireUser(req, res, next) {
    const payload = readToken(req, jwtSecret);
    const user = payload && (await User.findById(payload.sub));
    if (!user) return res.status(401).json({ error: "Please log in" });
    req.user = user;
    next();
  }

  function requireAdmin(req, res, next) {
    if (req.user.role !== "admin")
      return res.status(403).json({ error: "Admins only" });
    next();
  }

  return { requireUser, requireAdmin };
}
