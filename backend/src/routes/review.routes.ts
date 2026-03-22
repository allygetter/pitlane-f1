import { Router } from "express";
import { body } from "express-validator";
import { authenticate, optionalAuth } from "../middleware/auth.middleware";
import { getReviews, createReview, updateReview, deleteReview, toggleLike, getComments, addComment } from "../controllers/review.controller";

const router = Router();

router.get("/", optionalAuth, getReviews);
router.post("/", authenticate, [body("raceId").notEmpty(), body("content").isLength({ min: 10, max: 5000 })], createReview);
router.patch("/:id", authenticate, [body("content").isLength({ min: 10, max: 5000 })], updateReview);
router.delete("/:id", authenticate, deleteReview);
router.post("/:id/like", authenticate, toggleLike);
router.get("/:id/comments", getComments);
router.post("/:id/comments", authenticate, [body("content").isLength({ min: 1, max: 1000 })], addComment);

export default router;
