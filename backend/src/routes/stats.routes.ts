import { Router } from "express";
import { optionalAuth } from "../middleware/auth.middleware";
import { getSeasonStats } from "../controllers/social.controller";

const router = Router();
router.get("/season/:year", optionalAuth, getSeasonStats);
export default router;
