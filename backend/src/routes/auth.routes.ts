// src/routes/auth.routes.ts
import { Router } from "express";
import { body } from "express-validator";
import { rateLimit } from "express-rate-limit";
import { register, login, logout, refresh, me } from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";
import { validate } from "../middleware/auth.middleware";

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: "Too many auth attempts" } });
const router = Router();

router.post(
  "/register",
  authLimiter,
  [
    body("username").isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_]+$/),
    body("email").isEmail().normalizeEmail(),
    body("password").isLength({ min: 8 }),
    body("displayName").optional().isLength({ max: 60 }),
  ],
  validate,
  register
);

router.post(
  "/login",
  authLimiter,
  [body("login").notEmpty(), body("password").notEmpty()],
  validate,
  login
);

router.post("/logout", logout);
router.post("/refresh", refresh);
router.get("/me", authenticate, me);

export default router;
