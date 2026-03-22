import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

const router = Router();

router.get("/", authenticate, async (req, res, next) => {
  try {
    const lists = await prisma.userList.findMany({
      where: { userId: req.userId },
      include: { _count: { select: { entries: true } } },
      orderBy: { updatedAt: "desc" },
    });
    res.json({ ok: true, lists });
  } catch (err) { next(err); }
});

router.post("/", authenticate, async (req, res, next) => {
  try {
    const { title, description, isPublic = true } = req.body;
    const list = await prisma.userList.create({ data: { userId: req.userId!, title, description, isPublic } });
    res.status(201).json({ ok: true, list });
  } catch (err) { next(err); }
});

router.post("/:id/entries", authenticate, async (req, res, next) => {
  try {
    const { raceId, note } = req.body;
    const list = await prisma.userList.findUnique({ where: { id: req.params.id } });
    if (!list) throw new AppError("List not found", 404);
    if (list.userId !== req.userId) throw new AppError("Forbidden", 403);
    const entry = await prisma.userListEntry.create({ data: { listId: list.id, raceId, note } });
    res.status(201).json({ ok: true, entry });
  } catch (err) { next(err); }
});

export default router;
