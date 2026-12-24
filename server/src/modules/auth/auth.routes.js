import bcrypt from "bcrypt";
import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { User } from "./user.model.js";

const HASH_ROUNDS = 10;
const TOKEN_LIFETIME = "7d";
const DUPLICATE_KEY = 11000;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"));

const signupSchema = z.object({
  email,
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(40, "Name is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine((text) => Buffer.byteLength(text) <= 72, "Password is too long"),
});

const loginSchema = z.object({ email, password: z.string() });


const DUMMY_HASH = bcrypt.hashSync("no-such-user", HASH_ROUNDS);

export function authRoutes({ jwtSecret }) {
  const router = Router();

  function session(user) {
    const token = jwt.sign({}, jwtSecret, {
      subject: user.id,
      expiresIn: TOKEN_LIFETIME,
    });
    return { token, user: user.toPublic() };
  }

  router.post("/signup", async (req, res) => {
    const { password, ...details } = signupSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);

    try {
      const user = await User.create({ ...details, passwordHash });
      res.status(201).json(session(user));
    } catch (err) {
      if (err.code !== DUPLICATE_KEY) throw err;
      res.status(409).json({ error: "This email is already registered" });
    }
  });

  router.post("/login", async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email }).select("+passwordHash");
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );

    if (!user || !matches) {
      return res.status(401).json({ error: "Wrong email or password" });
    }
    res.json(session(user));
  });

  return router;
}
