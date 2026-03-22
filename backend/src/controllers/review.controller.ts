// src/controllers/review.controller.ts
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

// GET /api/v1/reviews?raceId=&page=
export const getReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { raceId, userId, sort = "popular" } = req.query;
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    const where: Record<string, unknown> = {};
    if (raceId) where.raceId = raceId;
    if (userId) where.userId = userId;

    const orderBy =
      sort === "recent"
        ? { createdAt: "desc" as const }
        : sort === "controversial"
        ? { commentCount: "desc" as const }
        : { likeCount: "desc" as const };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        include: {
          user: {
            select: { id: true, username: true, displayName: true, avatarUrl: true, isVerified: true },
          },
          raceLog: { select: { rating: true, watchedAt: true } },
          _count: { select: { likes: true, comments: true } },
        },
      }),
      prisma.review.count({ where }),
    ]);

    // Viewer likes
    const viewerId = req.userId;
    let viewerLikes: Set<string> = new Set();
    if (viewerId && reviews.length > 0) {
      const liked = await prisma.reviewLike.findMany({
        where: { userId: viewerId, reviewId: { in: reviews.map((r) => r.id) } },
        select: { reviewId: true },
      });
      viewerLikes = new Set(liked.map((l) => l.reviewId));
    }

    res.json({
      ok: true,
      reviews: reviews.map((r) => ({ ...r, isLiked: viewerLikes.has(r.id) })),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/reviews
export const createReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { raceId, content, containsSpoilers = false } = req.body;
    const userId = req.userId!;

    // Must have a log
    const log = await prisma.raceLog.findUnique({
      where: { userId_raceId: { userId, raceId } },
    });
    if (!log) throw new AppError("Log the race before reviewing it", 400);

    const existingReview = await prisma.review.findUnique({
      where: { userId_raceId: { userId, raceId } },
    });
    if (existingReview) throw new AppError("You already reviewed this race", 409);

    const [review] = await prisma.$transaction([
      prisma.review.create({
        data: { userId, raceId, raceLogId: log.id, content, containsSpoilers },
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      prisma.race.update({
        where: { id: raceId },
        data: { totalReviews: { increment: 1 } },
      }),
      prisma.activity.create({
        data: { userId, type: "WROTE_REVIEW", raceId },
      }),
    ]);

    res.status(201).json({ ok: true, review });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/reviews/:id
export const updateReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { content, containsSpoilers } = req.body;
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) throw new AppError("Review not found", 404);
    if (review.userId !== req.userId) throw new AppError("Forbidden", 403);

    const updated = await prisma.review.update({
      where: { id: req.params.id },
      data: { content, containsSpoilers },
    });
    res.json({ ok: true, review: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/reviews/:id
export const deleteReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) throw new AppError("Review not found", 404);
    if (review.userId !== req.userId && !req.isAdmin) throw new AppError("Forbidden", 403);

    await prisma.$transaction([
      prisma.review.delete({ where: { id: req.params.id } }),
      prisma.race.update({ where: { id: review.raceId }, data: { totalReviews: { decrement: 1 } } }),
    ]);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/reviews/:id/like
export const toggleLike = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id: reviewId } = req.params;
    const userId = req.userId!;

    const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { id: true, userId: true } });
    if (!review) throw new AppError("Review not found", 404);

    const existing = await prisma.reviewLike.findUnique({
      where: { userId_reviewId: { userId, reviewId } },
    });

    if (existing) {
      await prisma.$transaction([
        prisma.reviewLike.delete({ where: { userId_reviewId: { userId, reviewId } } }),
        prisma.review.update({ where: { id: reviewId }, data: { likeCount: { decrement: 1 } } }),
      ]);
      return res.json({ ok: true, liked: false });
    }

    await prisma.$transaction([
      prisma.reviewLike.create({ data: { userId, reviewId } }),
      prisma.review.update({ where: { id: reviewId }, data: { likeCount: { increment: 1 } } }),
      ...(review.userId !== userId
        ? [
            prisma.notification.create({
              data: {
                recipientId: review.userId,
                actorId: userId,
                type: "REVIEW_LIKED",
                entityId: reviewId,
                message: "liked your review",
              },
            }),
          ]
        : []),
    ]);

    res.json({ ok: true, liked: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/reviews/:id/comments
export const getComments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const comments = await prisma.comment.findMany({
      where: { reviewId: req.params.id, parentId: null },
      orderBy: { createdAt: "asc" },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        replies: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        _count: { select: { likes: true } },
      },
    });
    res.json({ ok: true, comments });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/reviews/:id/comments
export const addComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { content, parentId } = req.body;
    const userId = req.userId!;
    const reviewId = req.params.id;

    const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { id: true, userId: true } });
    if (!review) throw new AppError("Review not found", 404);

    const [comment] = await prisma.$transaction([
      prisma.comment.create({
        data: { userId, reviewId, content, parentId },
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      prisma.review.update({ where: { id: reviewId }, data: { commentCount: { increment: 1 } } }),
    ]);

    // Notify review author
    if (review.userId !== userId) {
      await prisma.notification.create({
        data: {
          recipientId: review.userId,
          actorId: userId,
          type: "REVIEW_COMMENTED",
          entityId: reviewId,
          message: "commented on your review",
        },
      });
    }

    res.status(201).json({ ok: true, comment });
  } catch (err) {
    next(err);
  }
};
