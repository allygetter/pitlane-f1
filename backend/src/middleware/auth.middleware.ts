// src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      isAdmin?: boolean;
    }
  }
}

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.access_token || req.headers.authorization?.replace("Bearer ", "");
    if (!token) throw new AppError("Authentication required", 401);

    const payload = jwt.verify(token, env.JWT_SECRET) as { sub: string; admin?: boolean };
    req.userId = payload.sub;
    req.isAdmin = payload.admin || false;
    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) return next(new AppError("Invalid token", 401));
    if (err instanceof jwt.TokenExpiredError) return next(new AppError("Token expired", 401));
    next(err);
  }
};

export const optionalAuth = (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.access_token || req.headers.authorization?.replace("Bearer ", "");
    if (token) {
      const payload = jwt.verify(token, env.JWT_SECRET) as { sub: string };
      req.userId = payload.sub;
    }
  } catch {
    // ignore
  }
  next();
};

export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.isAdmin) return next(new AppError("Admin access required", 403));
  next();
};

// ─────────────────────────────────────────────────────────
// src/middleware/errorHandler.ts
// ─────────────────────────────────────────────────────────

import { Request as Req, Response as Res, NextFunction as NF } from "express";
import { logger } from "../utils/logger";

export const errorHandler = (err: unknown, _req: Req, res: Res, _next: NF) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ ok: false, error: err.message });
  }

  logger.error(err);

  // Prisma unique constraint
  if ((err as { code?: string }).code === "P2002") {
    return res.status(409).json({ ok: false, error: "Duplicate entry" });
  }

  res.status(500).json({ ok: false, error: "Internal server error" });
};

// ─────────────────────────────────────────────────────────
// src/middleware/notFound.ts
// ─────────────────────────────────────────────────────────

export const notFound = (req: Req, res: Res) => {
  res.status(404).json({ ok: false, error: `Route ${req.method} ${req.path} not found` });
};

// ─────────────────────────────────────────────────────────
// src/middleware/validate.ts
// ─────────────────────────────────────────────────────────

import { validationResult } from "express-validator";

export const validate = (req: Req, res: Res, next: NF) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ ok: false, errors: errors.array() });
  }
  next();
};

// ─────────────────────────────────────────────────────────
// src/utils/AppError.ts
// ─────────────────────────────────────────────────────────

export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = "AppError";
  }
}

// ─────────────────────────────────────────────────────────
// src/utils/logger.ts
// ─────────────────────────────────────────────────────────

import { createLogger, format, transports } from "winston";

export const logger = createLogger({
  level: process.env.NODE_ENV === "production" ? "warn" : "debug",
  format: format.combine(
    format.timestamp(),
    format.colorize(),
    format.printf(({ timestamp, level, message }) => `${timestamp} [${level}]: ${message}`)
  ),
  transports: [new transports.Console()],
});
