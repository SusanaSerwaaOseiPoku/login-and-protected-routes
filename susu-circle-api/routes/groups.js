import { Router } from "express";
import {
  createGroup,
  deleteGroup,
  getGroup,
  listGroups,
  updateGroup,
} from "../controllers/groupsController.js";
import findGroup from "../middleware/findGroup.js";
import requireAuth from "../middleware/requireAuth.js";
import requireGroupOwner from "../middleware/requireGroupOwner.js";
import validateGroup, { validateGroupUpdate } from "../middleware/validateGroup.js";

const router = Router();

router.get("/", listGroups);
router.get("/:id", findGroup, getGroup);
router.post("/", requireAuth, validateGroup, createGroup);
router.patch(
  "/:id",
  requireAuth,
  findGroup,
  requireGroupOwner,
  validateGroupUpdate,
  updateGroup,
);
router.delete("/:id", requireAuth, findGroup, requireGroupOwner, deleteGroup);

export default router;
