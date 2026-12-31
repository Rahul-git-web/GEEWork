import cron from "node-cron";
import { isPostgres } from "../db/index.js";
import { getPrismaClient } from "../db/prisma.js";
import { emitTrackingBroadcast } from "../socket/socket.js";
import {
  STALE_DEVICE_MS,
  STALE_SESSION_MS,
  isDeviceFresh,
} from "../utils/trackingFreshness.js";
import { generateId } from "../utils/idGenerator.js";
import { getDateInTimezone, resolveUserTimezone } from "../utils/timezone.js";

let isSweepRunning = false;

function toValidMs(value) {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function updateMaxMs(map, userId, candidate) {
  const ms = toValidMs(candidate);
  if (ms === null) return;
  const prev = map.get(userId);
  if (prev === undefined || ms > prev) {
    map.set(userId, ms);
  }
}

export async function runStaleTrackingSweep({ nowMs = Date.now() } = {}) {
  if (isSweepRunning) return null;
  if (!isPostgres()) return null;

  isSweepRunning = true;
  try {
    const prisma = getPrismaClient();
    const deviceCutoff = new Date(nowMs - STALE_DEVICE_MS);
    const sessionCutoff = new Date(nowMs - STALE_SESSION_MS);
    const sessionCutoffMs = sessionCutoff.getTime();

    // 1. Mark stale online/tracking devices offline
    const staleDevicesResult = await prisma.userDevice.updateMany({
      where: {
        OR: [{ isOnline: true }, { isTracking: true }],
        lastSync: { lt: deviceCutoff },
      },
      data: {
        isOnline: false,
        isTracking: false,
      },
    });
    const staleDevicesCount = staleDevicesResult?.count || 0;

    // 2. Find candidate running timers and open work sessions older than STALE_SESSION_MS
    const [runningTimers, openWorkSessions] = await Promise.all([
      prisma.timer.findMany({
        where: {
          status: "running",
        },
        select: {
          id: true,
          userId: true,
          projectId: true,
          taskId: true,
          startTime: true,
          createdAt: true,
        },
      }),
      prisma.session.findMany({
        where: {
          endTime: null,
          type: "work",
        },
        select: {
          id: true,
          userId: true,
          startTime: true,
          createdAt: true,
        },
      }),
    ]);

    const candidateUserIds = Array.from(
      new Set([
        ...runningTimers.map((t) => t.userId),
        ...openWorkSessions.map((s) => s.userId),
      ]),
    ).filter(Boolean);

    let closedTimersCount = 0;
    let closedSessionsCount = 0;

    if (candidateUserIds.length > 0) {
      const [users, shotMaxRows, actMaxRows, locMaxRows] = await Promise.all([
        prisma.user.findMany({
          where: { id: { in: candidateUserIds } },
          select: {
            id: true,
            organizationId: true,
            reportTimezone: true,
            organization: {
              select: {
                timezone: true,
              },
            },
            devices: {
              select: {
                isOnline: true,
                isTracking: true,
                lastSync: true,
              },
            },
          },
        }),
        prisma.screenshot.groupBy({
          by: ["userId"],
          where: { userId: { in: candidateUserIds } },
          _max: { capturedAt: true },
        }),
        prisma.activity.groupBy({
          by: ["userId"],
          where: { userId: { in: candidateUserIds } },
          _max: { eventTimestamp: true, createdAt: true },
        }),
        prisma.location.groupBy({
          by: ["userId"],
          where: { userId: { in: candidateUserIds } },
          _max: { recordedAt: true },
        }),
      ]);

      const userMap = new Map();
      const lastSeenMap = new Map();

      for (const u of users) {
        userMap.set(u.id, u);
        if (Array.isArray(u.devices)) {
          for (const d of u.devices) {
            updateMaxMs(lastSeenMap, u.id, d.lastSync);
          }
        }
      }
      for (const row of shotMaxRows) {
        updateMaxMs(lastSeenMap, row.userId, row._max?.capturedAt);
      }
      for (const row of actMaxRows) {
        updateMaxMs(lastSeenMap, row.userId, row._max?.eventTimestamp);
        updateMaxMs(lastSeenMap, row.userId, row._max?.createdAt);
      }
      for (const row of locMaxRows) {
        updateMaxMs(lastSeenMap, row.userId, row._max?.recordedAt);
      }

      const stoppedUsers = new Map();

      const resolveStaleCloseMs = (userId, startVal, createdAtVal) => {
        const user = userMap.get(userId);
        if (!user) return null;

        // Skip users that still have a fresh tracking device heartbeat
        if (
          Array.isArray(user.devices) &&
          user.devices.some((d) => isDeviceFresh(d, nowMs))
        ) {
          return null;
        }

        const startMs = toValidMs(startVal) ?? toValidMs(createdAtVal);
        if (startMs === null || startMs >= sessionCutoffMs) {
          return null;
        }

        const lastSeenMs = lastSeenMap.get(userId) ?? null;

        // Skip if telemetry/sync occurred within STALE_SESSION_MS
        if (lastSeenMs !== null && nowMs - lastSeenMs < STALE_SESSION_MS) {
          return null;
        }

        // Never use NOW(): close at the last known telemetry/sync timestamp, clamped >= startMs and <= nowMs
        const candidateCloseMs = lastSeenMs !== null ? lastSeenMs : startMs;
        return Math.min(nowMs, Math.max(startMs, candidateCloseMs));
      };

      for (const timer of runningTimers) {
        const closeMs = resolveStaleCloseMs(
          timer.userId,
          timer.startTime,
          timer.createdAt,
        );
        if (closeMs === null) continue;

        const startMs = toValidMs(timer.startTime) ?? toValidMs(timer.createdAt) ?? closeMs;
        const duration = Math.max(0, Math.floor((closeMs - startMs) / 1000));

        const res = await prisma.timer.updateMany({
          where: {
            id: timer.id,
            status: "running",
          },
          data: {
            status: "stopped",
            endTime: new Date(closeMs),
            duration,
          },
        });

        if (res?.count > 0) {
          closedTimersCount += res.count;
          const user = userMap.get(timer.userId);
          stoppedUsers.set(
            timer.userId,
            user?.organizationId || null,
          );

          if (duration > 0 && closeMs > startMs) {
            const startDate = new Date(startMs);
            const closeDate = new Date(closeMs);
            const timezone = resolveUserTimezone(user, null);
            const sessionDate = getDateInTimezone(startDate, timezone);

            const existingSession = await prisma.session.findFirst({
              where: {
                userId: timer.userId,
                type: "work",
                startTime: { lt: closeDate },
                endTime: { gt: startDate },
              },
              select: { id: true },
            });

            if (!existingSession) {
              await prisma.session.create({
                data: {
                  id: generateId(),
                  userId: timer.userId,
                  projectId: timer.projectId || null,
                  taskId: timer.taskId || null,
                  startTime: startDate,
                  endTime: closeDate,
                  duration,
                  date: sessionDate,
                  type: "work",
                  source: "tracking",
                },
              });
            }

            if (timer.projectId && timer.taskId) {
              const existingProjectTracking = await prisma.projectTracking.findFirst({
                where: {
                  userId: timer.userId,
                  projectId: timer.projectId,
                  taskId: timer.taskId,
                  startTime: { lt: closeDate },
                  endTime: { gt: startDate },
                },
                select: { id: true },
              });

              if (!existingProjectTracking) {
                await prisma.projectTracking.create({
                  data: {
                    id: generateId(),
                    userId: timer.userId,
                    projectId: timer.projectId,
                    taskId: timer.taskId,
                    startTime: startDate,
                    endTime: closeDate,
                    duration,
                    date: sessionDate,
                  },
                });
              }
            }
          }
        }
      }

      for (const session of openWorkSessions) {
        const closeMs = resolveStaleCloseMs(
          session.userId,
          session.startTime,
          session.createdAt,
        );
        if (closeMs === null) continue;

        const startMs =
          toValidMs(session.startTime) ?? toValidMs(session.createdAt) ?? closeMs;
        const duration = Math.max(0, Math.floor((closeMs - startMs) / 1000));

        const res = await prisma.session.updateMany({
          where: {
            id: session.id,
            endTime: null,
          },
          data: {
            endTime: new Date(closeMs),
            duration,
          },
        });

        if (res?.count > 0) {
          closedSessionsCount += res.count;
          stoppedUsers.set(
            session.userId,
            userMap.get(session.userId)?.organizationId || null,
          );
        }
      }

      for (const [userId, organizationId] of stoppedUsers.entries()) {
        try {
          emitTrackingBroadcast("tracking:stopped", {
            userId,
            organizationId,
            status: "stopped",
            isTracking: false,
            isBreak: false,
            extra: { reason: "stale-heartbeat" },
          });
        } catch {
          // Socket broadcast errors must not abort cleanup
        }
      }
    }

    if (
      staleDevicesCount > 0 ||
      closedTimersCount > 0 ||
      closedSessionsCount > 0
    ) {
      console.info(
        `[StaleTracking] Cleaned up devices=${staleDevicesCount}, timers=${closedTimersCount}, sessions=${closedSessionsCount}`,
      );
    }

    return {
      staleDevicesCount,
      closedTimersCount,
      closedSessionsCount,
    };
  } catch (err) {
    console.error("[StaleTracking] Sweep failed:", err?.message || err);
    return null;
  } finally {
    isSweepRunning = false;
  }
}

export const startStaleTrackingJob = () => {
  void runStaleTrackingSweep();
  cron.schedule("*/2 * * * *", () => {
    void runStaleTrackingSweep();
  });
  console.info(
    `Stale tracking sweeper initialized (every 2m; device=${STALE_DEVICE_MS}ms, session=${STALE_SESSION_MS}ms)`,
  );
};
