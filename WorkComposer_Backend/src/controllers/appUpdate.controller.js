import crypto from "crypto";
import Organization from "../models/organization.model.js";
import User from "../models/user.model.js";
import sendEmail from "../utils/sendEmail.js";
import {
  escapeHtml,
  sanitizeHttpUrl,
  resolveAppBaseUrl,
} from "../utils/emailSanitizer.js";
import { normalizeId } from "../security/effectiveAuthContext.js";

const DEFAULT_DESKTOP_DOWNLOAD_URL =
  process.env.DESKTOP_DOWNLOAD_URL ||
  "https://github.com/Rahul-git-web/WorkComposer/releases";

// Tracks announced `(orgId:version)` pairs in memory to prevent duplicate emails
const announcedVersionsByOrg = new Set();

function safeCompareSecret(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string" || !expected) {
    return false;
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isInternalReleaseAuthorized(req) {
  const secret = process.env.APP_UPDATE_ANNOUNCE_SECRET;
  if (!secret) return false;

  const headerSecret = req.headers["x-release-secret"];
  if (typeof headerSecret === "string" && safeCompareSecret(headerSecret.trim(), secret)) {
    return true;
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (safeCompareSecret(token, secret)) {
      return true;
    }
  }

  return false;
}

function buildReleaseAnnouncementHtml({
  recipientName,
  organizationName,
  version,
  releaseNotes,
  downloadUrl,
}) {
  const safeName = escapeHtml(recipientName || "there");
  const safeOrg = escapeHtml(organizationName || "your organization");
  const safeVersion = escapeHtml(version);
  const safeNotes = releaseNotes ? escapeHtml(releaseNotes).replace(/\r?\n/g, "<br />") : "";
  const safeUrl = sanitizeHttpUrl(downloadUrl, resolveAppBaseUrl());

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #4f46e5;">WorkComposer Desktop v${safeVersion} Released</h2>
      <p>Hi ${safeName},</p>
      <p>A new version of the WorkComposer Desktop app (<strong>v${safeVersion}</strong>) is now available for <strong>${safeOrg}</strong>.</p>
      ${safeNotes ? `<div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin: 16px 0;"><strong>What's new:</strong><br />${safeNotes}</div>` : ""}
      <p style="margin: 20px 0;">
        <a href="${safeUrl}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600;">
          View Release &amp; Download
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b;">
        You received this notice because "Stay Updated on Desktop App Releases" is enabled for your organization.
      </p>
    </div>
  `;
}

/**
 * POST /api/app-updates/announce
 * Sends desktop release announcement emails to active members/admins in organizations
 * that have `appUpdates.desktopReleaseEmails === true`, deduplicated per `(orgId, version)`.
 */
export const announceDesktopRelease = async (req, res) => {
  try {
    const rawVersion = req.body?.version;
    const version = typeof rawVersion === "string" ? rawVersion.trim().replace(/^v/i, "") : "";
    if (!version || version.length > 64) {
      return res.status(400).json({
        message: "Valid desktop app version is required.",
      });
    }

    const releaseNotes =
      typeof req.body?.releaseNotes === "string" ? req.body.releaseNotes.trim().slice(0, 4000) : "";
    const downloadUrl =
      typeof req.body?.downloadUrl === "string" && req.body.downloadUrl.trim()
        ? req.body.downloadUrl.trim()
        : DEFAULT_DESKTOP_DOWNLOAD_URL;

    const isInternal = Boolean(req.isInternalReleaseAdmin);
    let organizations = [];

    if (isInternal) {
      const requestedOrgId = req.body?.organizationId ? normalizeId(req.body.organizationId) : null;
      organizations = requestedOrgId
        ? [await Organization.findById(requestedOrgId)].filter(Boolean)
        : await Organization.find({});
    } else {
      const callerOrgId = normalizeId(
        req.user?.organizationId || req.user?.organization?._id || req.user?.organization?.id || req.user?.organization,
      );
      if (!callerOrgId) {
        return res.status(401).json({ message: "Missing organization context." });
      }
      const org = await Organization.findById(callerOrgId);
      if (org) organizations = [org];
    }

    let emailsSent = 0;
    let skippedOrgs = 0;
    let duplicateOrgs = 0;
    const failedRecipients = [];

    for (const org of organizations) {
      const orgId = normalizeId(org._id || org.id);
      if (!orgId) continue;

      if (org.appUpdates?.desktopReleaseEmails !== true) {
        skippedOrgs += 1;
        continue;
      }

      const dedupeKey = `${orgId}:${version}`;
      if (announcedVersionsByOrg.has(dedupeKey)) {
        duplicateOrgs += 1;
        continue;
      }

      const users = await User.find({
        organization: orgId,
        isArchived: false,
      });

      const recipients = (users || []).filter(
        (u) => u && u.isArchived !== true && typeof u.email === "string" && u.email.includes("@"),
      );

      let orgSentCount = 0;
      for (const user of recipients) {
        const html = buildReleaseAnnouncementHtml({
          recipientName: [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email,
          organizationName: org.name,
          version,
          releaseNotes,
          downloadUrl,
        });

        try {
          await sendEmail(
            user.email,
            `WorkComposer Desktop v${version} is now available`,
            html,
          );
          emailsSent += 1;
          orgSentCount += 1;
        } catch (emailErr) {
          failedRecipients.push(user.email);
          console.error(`Failed to send release email to ${user.email}:`, emailErr?.message || emailErr);
        }
      }

      if (orgSentCount > 0 || recipients.length === 0) {
        announcedVersionsByOrg.add(dedupeKey);
      }
    }

    return res.status(200).json({
      message: "Desktop release announcement processed.",
      version,
      emailsSent,
      skippedOrgs,
      duplicateOrgs,
      failedCount: failedRecipients.length,
    });
  } catch (err) {
    console.error("announceDesktopRelease error:", err);
    return res.status(500).json({
      message: "Failed to process release announcement.",
    });
  }
};
