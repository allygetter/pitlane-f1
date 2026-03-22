// src/controllers/feed.controller.ts
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";

export const getFeed = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 30, 50);

    // Get IDs of people the user follows
    const following = await prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });
    const followingIds = [userId, ...following.map((f) => f.followingId)];

    const activities = await prisma.activity.findMany({
      where: { userId: { in: followingIds } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    // Enrich activities with entity data
    const raceIds = [...new Set(activities.filter((a) => a.raceId).map((a) => a.raceId!))];
    const reviewIds = [...new Set(activities.filter((a) => a.reviewId).map((a) => a.reviewId!))];

    const [races, reviews] = await Promise.all([
      raceIds.length > 0
        ? prisma.race.findMany({
            where: { id: { in: raceIds } },
            select: { id: true, raceName: true, season: true, round: true, country: true, imageUrl: true },
          })
        : [],
      reviewIds.length > 0
        ? prisma.review.findMany({
            where: { id: { in: reviewIds } },
            select: { id: true, content: true, likeCount: true },
          })
        : [],
    ]);

    const raceMap = Object.fromEntries(races.map((r) => [r.id, r]));
    const reviewMap = Object.fromEntries(reviews.map((r) => [r.id, r]));

    const enriched = activities.map((a) => ({
      ...a,
      race: a.raceId ? raceMap[a.raceId] : null,
      review: a.reviewId ? reviewMap[a.reviewId] : null,
    }));

    res.json({ ok: true, activities: enriched, page, hasMore: activities.length === limit });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// src/controllers/search.controller.ts
// ─────────────────────────────────────────────────────────

export const search = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = String(req.query.q || "").trim();
    const type = req.query.type || "all"; // all | race | user | driver
    const limit = Math.min(Number(req.query.limit) || 10, 20);

    if (q.length < 2) {
      return res.json({ ok: true, races: [], users: [], drivers: [] });
    }

    const [races, users, drivers] = await Promise.all([
      type === "all" || type === "race"
        ? prisma.race.findMany({
            where: {
              OR: [
                { raceName: { contains: q, mode: "insensitive" } },
                { country: { contains: q, mode: "insensitive" } },
                { circuitName: { contains: q, mode: "insensitive" } },
              ],
            },
            take: limit,
            select: {
              id: true, raceName: true, season: true, round: true, country: true,
              date: true, imageUrl: true, avgRating: true,
            },
            orderBy: { popularityScore: "desc" },
          })
        : [],
      type === "all" || type === "user"
        ? prisma.user.findMany({
            where: {
              OR: [
                { username: { contains: q, mode: "insensitive" } },
                { displayName: { contains: q, mode: "insensitive" } },
              ],
            },
            take: limit,
            select: {
              id: true, username: true, displayName: true, avatarUrl: true, isVerified: true,
              _count: { select: { followers: true } },
            },
          })
        : [],
      type === "all" || type === "driver"
        ? prisma.driver.findMany({
            where: {
              OR: [
                { firstName: { contains: q, mode: "insensitive" } },
                { lastName: { contains: q, mode: "insensitive" } },
                { code: { contains: q, mode: "insensitive" } },
              ],
            },
            take: limit,
            select: { id: true, driverId: true, firstName: true, lastName: true, code: true, nationality: true, imageUrl: true },
          })
        : [],
    ]);

    res.json({ ok: true, races, users, drivers, query: q });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// src/controllers/stats.controller.ts
// ─────────────────────────────────────────────────────────

export const getSeasonStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const year = Number(req.params.year);
    const userId = req.userId;

    const races = await prisma.race.findMany({
      where: { season: year },
      orderBy: { round: "asc" },
      select: {
        id: true, round: true, raceName: true, country: true, avgRating: true,
        totalLogs: true, totalReviews: true,
      },
    });

    const seasonAgg = await prisma.raceLog.aggregate({
      where: { race: { season: year }, rating: { not: null } },
      _avg: { rating: true },
      _count: { rating: true },
    });

    let userStats = null;
    if (userId) {
      const userLogs = await prisma.raceLog.findMany({
        where: { userId, race: { season: year } },
        select: { raceId: true, rating: true, watchedAt: true },
      });
      const userAgg = await prisma.raceLog.aggregate({
        where: { userId, race: { season: year }, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      });

      userStats = {
        logsCount: userLogs.length,
        totalRaces: races.length,
        completionPct: Math.round((userLogs.length / races.length) * 100),
        avgRating: userAgg._avg.rating,
        ratedCount: userAgg._count.rating,
        loggedRaceIds: userLogs.map((l) => l.raceId),
      };
    }

    res.json({
      ok: true,
      year,
      races,
      globalStats: {
        avgRating: seasonAgg._avg.rating,
        totalLogs: seasonAgg._count.rating,
      },
      userStats,
    });
  } catch (err) {
    next(err);
  }
};

export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const page = Number(req.query.page) || 1;
    const limit = 20;

    const [notifs, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { recipientId: userId },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      prisma.notification.count({ where: { recipientId: userId, isRead: false } }),
    ]);

    // Mark as read
    await prisma.notification.updateMany({
      where: { recipientId: userId, isRead: false },
      data: { isRead: true },
    });

    res.json({ ok: true, notifications: notifs, unreadCount });
  } catch (err) {
    next(err);
  }
};
