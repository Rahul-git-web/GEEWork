import express from "express";
import { getRoleById, getRoles, updateRole } from "../controllers/role.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";

const router = express.Router();

router.get("/", protect, requirePermission("manage_settings"), getRoles);
router.put("/:id", protect, updateRole);
router.get("/:id", protect, requirePermission("manage_settings"), getRoleById);

export default router;