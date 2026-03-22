import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { getNotifications } from "../controllers/social.controller";

const router = Router();
router.get("/", authenticate, getNotifications);
export default router;
