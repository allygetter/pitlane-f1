// src/controllers/auth.controller.ts
import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

const SALT_ROUNDS = 12;

const signTokens = (userId: string) => {
  const accessToken = jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
  const refreshToken = jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
  return { accessToken, refreshToken };
};

const setCookies = (res: Response, accessToken: string, refreshToken: string) => {
  const isProd = env.NODE_ENV === "production";
  res.cookie("access_token", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
    maxAge: 15 * 60 * 1000, // 15 min
  });
  res.cookie("refresh_token", refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/api/v1/auth/refresh",
  });
};

// POST /api/v1/auth/register
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, email, password, displayName } = req.body;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    });

    if (existing?.email === email)
      throw new AppError("Email already in use", 409);
    if (existing?.username === username)
      throw new AppError("Username already taken", 409);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: { username, email, passwordHash, displayName: displayName || username },
      select: { id: true, username: true, email: true, displayName: true, avatarUrl: true },
    });

    const { accessToken, refreshToken } = signTokens(user.id);
    setCookies(res, accessToken, refreshToken);

    res.status(201).json({ ok: true, user });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/login
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { login: loginId, password } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: loginId }, { username: loginId }],
      },
    });

    if (!user) throw new AppError("Invalid credentials", 401);

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AppError("Invalid credentials", 401);

    const { accessToken, refreshToken } = signTokens(user.id);
    setCookies(res, accessToken, refreshToken);

    res.json({
      ok: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        isAdmin: user.isAdmin,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/logout
export const logout = (_req: Request, res: Response) => {
  res.clearCookie("access_token");
  res.clearCookie("refresh_token", { path: "/api/v1/auth/refresh" });
  res.json({ ok: true, message: "Logged out" });
};

// POST /api/v1/auth/refresh
export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) throw new AppError("No refresh token", 401);

    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as { sub: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true },
    });
    if (!user) throw new AppError("User not found", 401);

    const { accessToken, refreshToken } = signTokens(user.id);
    setCookies(res, accessToken, refreshToken);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/auth/me
export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        favoriteDriver: true,
        favoriteTeam: true,
        isVerified: true,
        isAdmin: true,
        createdAt: true,
        _count: {
          select: {
            raceLogs: true,
            reviews: true,
            following: true,
            followers: true,
          },
        },
      },
    });
    if (!user) throw new AppError("User not found", 404);
    res.json({ ok: true, user });
  } catch (err) {
    next(err);
  }
};
