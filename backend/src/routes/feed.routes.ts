import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { getFeed } from "../controllers/social.controller";

const router = Router();
router.get("/", authenticate, getFeed);
export default router;
