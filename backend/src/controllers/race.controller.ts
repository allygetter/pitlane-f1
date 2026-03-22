// src/controllers/race.controller.ts
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { ergastService } from "../services/ergast.service";

// GET /api/v1/races/seasons
export const getSeasons = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    let seasons = await prisma.season.findMany({
      orderBy: { year: "desc" },
      include: { _count: { select: { races: true } } },
    });

    if (seasons.length === 0) {
      // Bootstrap from Ergast
      await ergastService.syncSeasons();
      seasons = await prisma.season.findMany({ orderBy: { year: "desc" } });
    }

    res.json({ ok: true, seasons });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/races/seasons/:year
export const getSeasonRaces = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const year = Number(req.params.year);
    if (isNaN(year)) throw new AppError("Invalid year", 400);

    let races = await prisma.race.findMany({
      where: { season: year },
      orderBy: { round: "asc" },
      select: {
        id: true, ergastId: true, season: true, round: true, raceName: true,
        circuitName: true, country: true, locality: true, date: true, time: true,
        imageUrl: true, avgRating: true, totalLogs: true, totalReviews: true, popularityScore: true,
      },
    });

    if (races.length === 0) {
      await ergastService.syncSeason(year);
      races = await prisma.race.findMany({
        where: { season: year },
        orderBy: { round: "asc" },
      });
    }

    res.json({ ok: true, season: year, races, total: races.length });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/races/:id
export const getRace = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const race = await prisma.race.findUnique({
      where: { id },
      include: {
        results: {
          orderBy: [{ position: "asc" }],
          include: {
            driver: true,
            constructor: true,
          },
          take: 20,
        },
        reviews: {
          orderBy: [{ likeCount: "desc" }, { createdAt: "desc" }],
          take: 5,
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
        _count: { select: { raceLogs: true, reviews: true, watchlist: true } },
      },
    });

    if (!race) throw new AppError("Race not found", 404);

    // Rating distribution
    const ratingDist = await prisma.raceLog.groupBy({
      by: ["rating"],
      where: { raceId: id, rating: { not: null } },
      _count: { rating: true },
      orderBy: { rating: "asc" },
    });

    // Viewer state
    let viewerLog = null;
    let isOnWatchlist = false;

    if (userId) {
      [viewerLog, isOnWatchlist] = await Promise.all([
        prisma.raceLog.findUnique({
          where: { userId_raceId: { userId, raceId: id } },
          include: { review: true },
        }),
        prisma.watchlist.findUnique({
          where: { userId_raceId: { userId, raceId: id } },
        }).then(Boolean),
      ]);
    }

    res.json({ ok: true, race, ratingDist, viewerLog, isOnWatchlist });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/races/trending
export const getTrending = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const races = await prisma.race.findMany({
      orderBy: { popularityScore: "desc" },
      take: 20,
      select: {
        id: true, raceName: true, season: true, round: true, country: true,
        date: true, imageUrl: true, avgRating: true, totalLogs: true, popularityScore: true,
      },
    });
    res.json({ ok: true, races });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/races/top-rated
export const getTopRated = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 25, 100);
    const races = await prisma.race.findMany({
      where: { avgRating: { not: null }, totalLogs: { gte: 5 } },
      orderBy: { avgRating: "desc" },
      take: limit,
      select: {
        id: true, raceName: true, season: true, round: true, country: true,
        date: true, imageUrl: true, avgRating: true, totalLogs: true,
      },
    });
    res.json({ ok: true, races });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/races/drivers/:driverId
export const getDriver = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const driver = await prisma.driver.findUnique({
      where: { driverId: req.params.driverId },
      include: {
        results: {
          orderBy: { race: { date: "desc" } },
          take: 20,
          include: {
            race: { select: { id: true, raceName: true, season: true, round: true, date: true } },
            constructor: { select: { id: true, name: true, imageUrl: true } },
          },
        },
      },
    });

    if (!driver) throw new AppError("Driver not found", 404);
    res.json({ ok: true, driver });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/races/constructors/:constructorId
export const getConstructor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const constructor = await prisma.constructor.findUnique({
      where: { constructorId: req.params.constructorId },
      include: {
        results: {
          orderBy: { race: { date: "desc" } },
          take: 20,
          include: {
            race: { select: { id: true, raceName: true, season: true, round: true, date: true } },
            driver: { select: { id: true, firstName: true, lastName: true, code: true } },
          },
        },
      },
    });

    if (!constructor) throw new AppError("Constructor not found", 404);
    res.json({ ok: true, constructor });
  } catch (err) {
    next(err);
  }
};
