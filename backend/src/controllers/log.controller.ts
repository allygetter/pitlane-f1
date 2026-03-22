// src/controllers/log.controller.ts
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

// POST /api/v1/logs
export const logRace = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { raceId, rating, watchedAt, rewatchCount = 0, containsSpoilers = false } = req.body;
    const userId = req.userId!;

    const race = await prisma.race.findUnique({ where: { id: raceId }, select: { id: true } });
    if (!race) throw new AppError("Race not found", 404);

    const existing = await prisma.raceLog.findUnique({
      where: { userId_raceId: { userId, raceId } },
    });
    if (existing) throw new AppError("Already logged this race", 409);

    // Use transaction to keep denormalized stats in sync
    const [log] = await prisma.$transaction(async (tx) => {
      const newLog = await tx.raceLog.create({
        data: { userId, raceId, rating, watchedAt: watchedAt ? new Date(watchedAt) : new Date(), rewatchCount, containsSpoilers },
      });

      // Update race aggregate stats
      const agg = await tx.raceLog.aggregate({
        where: { raceId, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.race.update({
        where: { id: raceId },
        data: {
          totalLogs: { increment: 1 },
          avgRating: agg._avg.rating,
          // Popularity: logs * 1 + reviews * 3 (updated via triggers)
          popularityScore: { increment: 1 },
        },
      });

      // Remove from watchlist if present
      await tx.watchlist.deleteMany({ where: { userId, raceId } });

      // Activity
      await tx.activity.create({ data: { userId, type: rating ? "RATED_RACE" : "LOGGED_RACE", raceId } });

      return [newLog];
    });

    res.status(201).json({ ok: true, log });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/logs/:id
export const updateLog = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rating, watchedAt, rewatchCount, containsSpoilers } = req.body;
    const log = await prisma.raceLog.findUnique({ where: { id: req.params.id } });
    if (!log) throw new AppError("Log not found", 404);
    if (log.userId !== req.userId) throw new AppError("Forbidden", 403);

    const updated = await prisma.raceLog.update({
      where: { id: req.params.id },
      data: { rating, watchedAt: watchedAt ? new Date(watchedAt) : undefined, rewatchCount, containsSpoilers },
    });

    // Recalc avgRating
    const agg = await prisma.raceLog.aggregate({
      where: { raceId: log.raceId, rating: { not: null } },
      _avg: { rating: true },
    });
    await prisma.race.update({ where: { id: log.raceId }, data: { avgRating: agg._avg.rating } });

    res.json({ ok: true, log: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/logs/:id
export const deleteLog = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const log = await prisma.raceLog.findUnique({ where: { id: req.params.id } });
    if (!log) throw new AppError("Log not found", 404);
    if (log.userId !== req.userId) throw new AppError("Forbidden", 403);

    await prisma.$transaction([
      prisma.raceLog.delete({ where: { id: req.params.id } }),
      prisma.race.update({ where: { id: log.raceId }, data: { totalLogs: { decrement: 1 }, popularityScore: { decrement: 1 } } }),
    ]);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/logs/watchlist
export const toggleWatchlist = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { raceId } = req.body;
    const userId = req.userId!;

    const existing = await prisma.watchlist.findUnique({ where: { userId_raceId: { userId, raceId } } });

    if (existing) {
      await prisma.watchlist.delete({ where: { userId_raceId: { userId, raceId } } });
      return res.json({ ok: true, onWatchlist: false });
    }

    await prisma.watchlist.create({ data: { userId, raceId } });
    await prisma.activity.create({ data: { userId, type: "ADDED_WATCHLIST", raceId } });

    res.json({ ok: true, onWatchlist: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/logs/watchlist
export const getWatchlist = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const watchlist = await prisma.watchlist.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        race: {
          select: {
            id: true, raceName: true, season: true, round: true, country: true,
            date: true, imageUrl: true, avgRating: true,
          },
        },
      },
    });
    res.json({ ok: true, watchlist: watchlist.map((w) => ({ ...w.race, addedAt: w.createdAt })) });
  } catch (err) {
    next(err);
  }
};
