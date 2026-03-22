import { Router } from "express";
import { optionalAuth } from "../middleware/auth.middleware";
import { search } from "../controllers/social.controller";

const router = Router();
router.get("/", optionalAuth, search);
export default router;
