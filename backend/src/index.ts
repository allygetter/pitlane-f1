import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";

import { env } from "./config/env";
import { logger } from "./utils/logger";
import { errorHandler } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";

// Routes
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import raceRoutes from "./routes/race.routes";
import reviewRoutes from "./routes/review.routes";
import logRoutes from "./routes/log.routes";
import feedRoutes from "./routes/feed.routes";
import searchRoutes from "./routes/search.routes";
import notificationRoutes from "./routes/notification.routes";
import listRoutes from "./routes/list.routes";
import statsRoutes from "./routes/stats.routes";

const app = express();

// ─── Security Middleware ───────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  })
);

// ─── Global Rate Limiter ──────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later." },
});
app.use(globalLimiter);

// ─── Body Parsing ─────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── Logging ──────────────────────────────────────────────
if (env.NODE_ENV !== "test") {
  app.use(morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }));
}

// ─── Health Check ─────────────────────────────────────────
app.get("/health", (_req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString(), env: env.NODE_ENV })
);

// ─── API Routes ───────────────────────────────────────────
const v1 = express.Router();

v1.use("/auth", authRoutes);
v1.use("/users", userRoutes);
v1.use("/races", raceRoutes);
v1.use("/reviews", reviewRoutes);
v1.use("/logs", logRoutes);
v1.use("/feed", feedRoutes);
v1.use("/search", searchRoutes);
v1.use("/notifications", notificationRoutes);
v1.use("/lists", listRoutes);
v1.use("/stats", statsRoutes);

app.use("/api/v1", v1);

// ─── Error Handling ───────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────
const PORT = env.PORT || 4000;
app.listen(PORT, () => {
  logger.info(`🏎️  PitLane API running on port ${PORT} [${env.NODE_ENV}]`);
});

export default app;
