/**
 * Backfills missing `sessions` (and `project_trackings`) rows for stopped `timers`
 * that have `duration > 0` and no overlapping `type: "work"` session.
 *
 * Dry-run by default. Pass `--apply` to execute inserts.
 *
 * Examples:
 *   node scripts/backfillStaleTimerSessions.mjs --date=2026-12-31
 *   node scripts/backfillStaleTimerSessions.mjs --since=2026-12-30T00:00:00Z --user=Mangesh
 *   node scripts/backfillStaleTimerSessions.mjs --date=2026-12-31 --apply
 */
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import { generateId } from "../src/utils/idGenerator.js";
import { getDateInTimezone, getZonedDayRange, resolveUserTimezone } from "../src/utils/timezone.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

function parseArgs(argv) {
  const args = {
    apply: false,
    date: null,
    since: null,
    user: null,
  };
  for (const raw of argv) {
    if (raw === "--apply") {
      args.apply = true;
    } else if (raw.startsWith("--date=")) {
      args.date = raw.slice("--date=".length).trim();
    } else if (raw.startsWith("--since=")) {
      args.since = raw.slice("--since=".length).trim();
    } else if (raw.startsWith("--user=")) {
      args.user = raw.slice("--user=".length).trim();
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const prisma = new PrismaClient();

async function main() {
  const where = {
    status: "stopped",
    duration: { gt: 0 },
    startTime: { not: null },
    endTime: { not: null },
  };

  if (args.date && /^\d{4}-\d{2}-\d{2}$/.test(args.date)) {
    const range = getZonedDayRange(args.date, "Asia/Kolkata");
    where.startTime = { gte: range.start, lt: range.end };
  } else if (args.since) {
    const parsedSince = new Date(args.since);
    if (Number.isNaN(parsedSince.getTime())) {
      throw new Error(`Invalid --since timestamp: ${args.since}`);
    }
    where.startTime = { gte: parsedSince };
  }

  if (args.user) {
    const matchedUsers = await prisma.user.findMany({
      where: {
        OR: [
          { id: args.user },
          { email: { contains: args.user, mode: "insensitive" } },
          { firstName: { contains: args.user, mode: "insensitive" } },
          { lastName: { contains: args.user, mode: "insensitive" } },
        ],
      },
      select: { id: true },
    });
    const ids = matchedUsers.map((u) => u.id);
    if (ids.length === 0) {
      console.log(`No users matched --user=${args.user}.`);
      return;
    }
    where.userId = { in: ids };
  }

  const timers = await prisma.timer.findMany({
    where,
    orderBy: { startTime: "asc" },
    select: {
      id: true,
      userId: true,
      projectId: true,
      taskId: true,
      startTime: true,
      endTime: true,
      duration: true,
      user: {
        select: {
          firstName: true,
          lastName: true,
          reportTimezone: true,
          organization: {
            select: {
              timezone: true,
            },
          },
        },
      },
    },
  });

  console.log(
    `Mode: ${args.apply ? "APPLY (writes enabled)" : "DRY-RUN (no writes)"} | Candidate stopped timers: ${timers.length}`,
  );

  let missingSessions = 0;
  let insertedSessions = 0;
  let missingProjectTrackings = 0;
  let insertedProjectTrackings = 0;

  for (const timer of timers) {
    if (!timer.startTime || !timer.endTime || timer.endTime <= timer.startTime) {
      continue;
    }

    const duration = Math.max(
      0,
      Math.floor((timer.endTime.getTime() - timer.startTime.getTime()) / 1000),
    );
    if (duration <= 0) continue;

    const timezone = resolveUserTimezone(timer.user, null);
    const sessionDate = getDateInTimezone(timer.startTime, timezone);
    const label = `${timer.user?.firstName || ""} ${timer.user?.lastName || ""}`.trim() || timer.userId;

    const existingSession = await prisma.session.findFirst({
      where: {
        userId: timer.userId,
        type: "work",
        startTime: { lt: timer.endTime },
        endTime: { gt: timer.startTime },
      },
      select: { id: true },
    });

    if (!existingSession) {
      missingSessions += 1;
      console.log(
        `[MISSING SESSION] timer=${timer.id} user="${label}" date=${sessionDate} start=${timer.startTime.toISOString()} end=${timer.endTime.toISOString()} duration=${duration}s`,
      );
      if (args.apply) {
        await prisma.session.create({
          data: {
            id: generateId(),
            userId: timer.userId,
            projectId: timer.projectId || null,
            taskId: timer.taskId || null,
            startTime: timer.startTime,
            endTime: timer.endTime,
            duration,
            date: sessionDate,
            type: "work",
            source: "tracking",
          },
        });
        insertedSessions += 1;
      }
    }

    if (timer.projectId && timer.taskId) {
      const existingPt = await prisma.projectTracking.findFirst({
        where: {
          userId: timer.userId,
          projectId: timer.projectId,
          taskId: timer.taskId,
          startTime: { lt: timer.endTime },
          endTime: { gt: timer.startTime },
        },
        select: { id: true },
      });

      if (!existingPt) {
        missingProjectTrackings += 1;
        console.log(
          `[MISSING PROJECT_TRACKING] timer=${timer.id} user="${label}" date=${sessionDate} duration=${duration}s`,
        );
        if (args.apply) {
          await prisma.projectTracking.create({
            data: {
              id: generateId(),
              userId: timer.userId,
              projectId: timer.projectId,
              taskId: timer.taskId,
              startTime: timer.startTime,
              endTime: timer.endTime,
              duration,
              date: sessionDate,
            },
          });
          insertedProjectTrackings += 1;
        }
      }
    }
  }

  console.log(
    `Summary: missingSessions=${missingSessions}, insertedSessions=${insertedSessions}, missingProjectTrackings=${missingProjectTrackings}, insertedProjectTrackings=${insertedProjectTrackings}`,
  );
}

main()
  .catch((err) => {
    console.error("BACKFILL ERROR:", err?.message || err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
