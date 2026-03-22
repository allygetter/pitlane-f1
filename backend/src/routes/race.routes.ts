// src/routes/race.routes.ts
import { Router } from "express";
import { optionalAuth } from "../middleware/auth.middleware";
import { getSeasons, getSeasonRaces, getRace, getTrending, getTopRated, getDriver, getConstructor } from "../controllers/race.controller";

const router = Router();

router.get("/seasons", getSeasons);
router.get("/seasons/:year", getSeasonRaces);
router.get("/trending", optionalAuth, getTrending);
router.get("/top-rated", getTopRated);
router.get("/drivers/:driverId", getDriver);
router.get("/constructors/:constructorId", getConstructor);
router.get("/:id", optionalAuth, getRace);

export default router;
