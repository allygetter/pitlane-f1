// src/controllers/user.controller.ts
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

// GET /api/v1/users/:username
export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username } = req.params;
    const viewerId = req.userId;

    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        favoriteDriver: true,
        favoriteTeam: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: {
            raceLogs: true,
            reviews: true,
            followers: true,
            following: true,
          },
        },
      },
    });

    if (!user) throw new AppError("User not found", 404);

    let isFollowing = false;
    if (viewerId && viewerId !== user.id) {
      const follow = await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
      });
      isFollowing = !!follow;
    }

    // Average rating
    const ratingAgg = await prisma.raceLog.aggregate({
      where: { userId: user.id, rating: { not: null } },
      _avg: { rating: true },
      _count: { rating: true },
    });

    res.json({
      ok: true,
      user: {
        ...user,
        avgRating: ratingAgg._avg.rating,
        ratedCount: ratingAgg._count.rating,
        isFollowing,
      },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/users/me
export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { displayName, bio, favoriteDriver, favoriteTeam } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.userId },
      data: { displayName, bio, favoriteDriver, favoriteTeam },
      select: {
        id: true, username: true, displayName: true, bio: true,
        avatarUrl: true, favoriteDriver: true, favoriteTeam: true,
      },
    });

    res.json({ ok: true, user: updated });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/users/:username/follow
export const followUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username } = req.params;
    const followerId = req.userId!;

    const target = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (!target) throw new AppError("User not found", 404);
    if (target.id === followerId) throw new AppError("Cannot follow yourself", 400);

    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId, followingId: target.id } },
    });

    if (existing) {
      // Unfollow
      await prisma.follow.delete({
        where: { followerId_followingId: { followerId, followingId: target.id } },
      });
      return res.json({ ok: true, following: false });
    }

    // Follow
    await prisma.$transaction([
      prisma.follow.create({ data: { followerId, followingId: target.id } }),
      prisma.activity.create({
        data: { userId: followerId, type: "FOLLOWED_USER", targetUserId: target.id },
      }),
      prisma.notification.create({
        data: {
          recipientId: target.id,
          actorId: followerId,
          type: "NEW_FOLLOWER",
          message: "started following you",
        },
      }),
    ]);

    res.json({ ok: true, following: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/users/:username/followers
export const getFollowers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username } = req.params;
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (!user) throw new AppError("User not found", 404);

    const followers = await prisma.follow.findMany({
      where: { followingId: user.id },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        follower: {
          select: {
            id: true, username: true, displayName: true, avatarUrl: true, isVerified: true,
          },
        },
        createdAt: true,
      },
    });

    res.json({ ok: true, followers: followers.map((f) => ({ ...f.follower, followedAt: f.createdAt })) });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/users/:username/following
export const getFollowing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username } = req.params;
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (!user) throw new AppError("User not found", 404);

    const following = await prisma.follow.findMany({
      where: { followerId: user.id },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        following: {
          select: {
            id: true, username: true, displayName: true, avatarUrl: true, isVerified: true,
          },
        },
        createdAt: true,
      },
    });

    res.json({ ok: true, following: following.map((f) => ({ ...f.following, followedAt: f.createdAt })) });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/users/:username/logs
export const getUserLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username } = req.params;
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (!user) throw new AppError("User not found", 404);

    const [logs, total] = await Promise.all([
      prisma.raceLog.findMany({
        where: { userId: user.id },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { watchedAt: "desc" },
        include: {
          race: {
            select: {
              id: true, raceName: true, season: true, round: true,
              country: true, date: true, imageUrl: true, avgRating: true,
            },
          },
          review: { select: { id: true, content: true, likeCount: true } },
        },
      }),
      prisma.raceLog.count({ where: { userId: user.id } }),
    ]);

    res.json({ ok: true, logs, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};
