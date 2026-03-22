import { Router } from "express";
import { body } from "express-validator";
import { authenticate } from "../middleware/auth.middleware";
import { logRace, updateLog, deleteLog, toggleWatchlist, getWatchlist } from "../controllers/log.controller";

const router = Router();

router.post("/", authenticate, [body("raceId").notEmpty(), body("rating").optional().isFloat({ min: 0.5, max: 5 })], logRace);
router.patch("/:id", authenticate, updateLog);
router.delete("/:id", authenticate, deleteLog);
router.get("/watchlist", authenticate, getWatchlist);
router.post("/watchlist", authenticate, [body("raceId").notEmpty()], toggleWatchlist);

export default router;
