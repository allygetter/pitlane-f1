// src/routes/user.routes.ts
import { Router } from "express";
import { authenticate, optionalAuth } from "../middleware/auth.middleware";
import { getProfile, updateProfile, followUser, getFollowers, getFollowing, getUserLogs } from "../controllers/user.controller";

const router = Router();

router.get("/:username", optionalAuth, getProfile);
router.patch("/me", authenticate, updateProfile);
router.post("/:username/follow", authenticate, followUser);
router.get("/:username/followers", getFollowers);
router.get("/:username/following", getFollowing);
router.get("/:username/logs", optionalAuth, getUserLogs);

export default router;
