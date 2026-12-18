import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import {
  announceDesktopRelease,
  isInternalReleaseAuthorized,
} from "../controllers/appUpdate.controller.js";

const router = express.Router();

const authorizeReleaseAnnouncement = (req, res, next) => {
  if (isInternalReleaseAuthorized(req)) {
    req.isInternalReleaseAdmin = true;
    return next();
  }

  return protect(req, res, (authErr) => {
    if (authErr) return next(authErr);
    return requirePermission("manage_settings")(req, res, next);
  });
};

router.post("/announce", authorizeReleaseAnnouncement, announceDesktopRelease);

export default router;
