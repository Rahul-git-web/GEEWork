import { Server } from "socket.io";
import { sessionRepository } from "../db/repositories/session.repository.js";
import User from "../models/user.model.js";
import Role from "../models/role.model.js";
import ProjectTracking from "../models/projectTracking.model.js";
import { updateSyncStatus } from "../utils/updateSyncStatus.js";
import jwt from "jsonwebtoken";
import cookie from "cookie";
import { checkDailyWarning } from "../services/emailReport.service.js";
import { timerRepository } from "../db/repositories/timer.repository.js";
import { userRepository } from "../db/repositories/user.repository.js";
import { projectRepository } from "../db/repositories/project.repository.js";
import { taskRepository } from "../db/repositories/task.repository.js";
import { normalizeId, resolveEffectiveAuthContext } from "../security/effectiveAuthContext.js";
import { canMutateTimer, canTrackTask } from "../security/policyEvaluator.js";
import { runTransaction } from "../db/transaction.js";
import { isDuplicateKeyError } from "../db/errors.js";
import {
  resolveUserTimezone,
  getDateInTimezone,
  getZonedDayRange,
} from "../utils/timezone.js";

const MAX_BREAK_SPLIT_DAYS = 7;

/**
 * Persists a break interval split across user-timezone midnight boundaries.
 * Avoids dropping breaks across UTC/local midnight while capping pathological
 * multi-week stale timestamps.
 */
export async function persistBreakAcrossDays({
  userId,
  breakStart,
  breakEnd,
  timezone,
}) {
  const start = breakStart instanceof Date ? breakStart : new Date(breakStart);
  const end = breakEnd instanceof Date ? breakEnd : new Date(breakEnd);
  if (
    !userId ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return { createdDates: [], lastDate: null };
  }

  const createdDates = [];
  let cursorMs = start.getTime();
  const endMs = end.getTime();
  let daysProcessed = 0;

  while (cursorMs < endMs && daysProcessed < MAX_BREAK_SPLIT_DAYS) {
    const cursorDate = new Date(cursorMs);
    const dateKey = getDateInTimezone(cursorDate, timezone);
    const dayRange = getZonedDayRange(dateKey, timezone);
    const dayEndMs = dayRange.end.getTime();
    const sliceEndMs = Math.min(endMs, dayEndMs > cursorMs ? dayEndMs : endMs);
    const sliceDuration = Math.max(
      0,
      Math.floor((sliceEndMs - cursorMs) / 1000),
    );

    if (sliceDuration > 0) {
      await sessionRepository.create({
        userId,
        startTime: new Date(cursorMs),
        endTime: new Date(sliceEndMs),
        duration: sliceDuration,
        type: "break",
        date: dateKey,
      });
      createdDates.push(dateKey);
    }

    if (sliceEndMs <= cursorMs) break;
    cursorMs = sliceEndMs;
    daysProcessed += 1;
  }

  return {
    createdDates,
    lastDate: createdDates.length > 0 ? createdDates[createdDates.length - 1] : null,
  };
}

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: [
        process.env.FRONTEND_URL,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
      ].filter(Boolean),
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  // Strict Authoritative Socket.IO Authentication Middleware
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;

      if (!token) {
        const cookieHeader = socket.handshake.headers.cookie;
        if (cookieHeader) {
          const cookies = cookie.parse(cookieHeader);
          token = cookies.accessToken;
        }
      }

      if (!token && socket.handshake.headers?.authorization) {
        const authHeader = socket.handshake.headers.authorization;
        if (authHeader.startsWith("Bearer ")) {
          token = authHeader.substring(7);
        }
      }

      if (!token) {
        return next(new Error("Unauthorized"));
      }

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        if (err.name === "TokenExpiredError") {
          return next(new Error("TOKEN_EXPIRED"));
        }
        return next(new Error("Unauthorized"));
      }

      if (!decoded?.userId) {
        return next(new Error("Invalid token"));
      }

      const userId = normalizeId(decoded.userId);
      if (!userId) {
        return next(new Error("Invalid token"));
      }

      const user = await userRepository.findById(userId);
      if (!user || user.isArchived) {
        return next(new Error(user?.isArchived ? "Account archived" : "User not found"));
      }

      const orgId = normalizeId(user.organizationId || user.organization);
      if (!orgId) {
        return next(new Error("User organization missing"));
      }

      // Resolve caller EffectiveAuthContext authoritatively from authoritative DB
      const callerRoleDoc = user.roleRef ? await Role.findById(user.roleRef) : null;
      const authContext = resolveEffectiveAuthContext(user, callerRoleDoc);

      if (!authContext || !authContext.userId || !authContext.organizationId) {
        return next(new Error("Unauthorized: Invalid authorization context"));
      }

      // Establish trusted, authoritative context on socket
      socket.user = user;
      socket.userId = userId;
      socket.organizationId = orgId;
      socket.authContext = authContext;

      next();
    } catch (err) {
      console.error("SOCKET AUTH ERROR:", err.message);
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    console.info("Socket connected:", socket.id, "User:", socket.userId, "Org:", socket.organizationId);

    // Auto-join authenticated user room and organization room
    socket.join(`user:${socket.userId}`);
    socket.join(`organization:${socket.organizationId}`);

    // JOIN ORGANIZATION (Strict Tenant Boundary)
    socket.on("joinOrganization", (requestedOrgId, ack) => {
      const targetOrgId = normalizeId(requestedOrgId);

      // Sockets may ONLY join their own authoritative organization room
      if (!targetOrgId || targetOrgId !== socket.organizationId) {
        if (typeof ack === "function") {
          return ack({ status: "error", message: "Access denied" });
        }
        return socket.emit("organizationError", "Access denied");
      }

      if (socket.userId) {
        socket.join(`user:${socket.userId}`);
      }
      socket.join(`organization:${socket.organizationId}`);
      if (typeof ack === "function") {
        return ack({ status: "success" });
      }
    });

    // THEME PREFERENCE SYNCHRONIZATION
    socket.on("updateThemePreference", (data) => {
      const themeMode = data?.themeMode;
      const timerBarTheme = data?.timerBarTheme;
      const payload = {};

      if (
        themeMode === "system" ||
        themeMode === "light" ||
        themeMode === "dark"
      ) {
        payload.themeMode = themeMode;
      }
      if (
        timerBarTheme === "default" ||
        timerBarTheme === "fire" ||
        timerBarTheme === "air" ||
        timerBarTheme === "water"
      ) {
        payload.timerBarTheme = timerBarTheme;
      }

      if (Object.keys(payload).length > 0 && socket.userId) {
        socket
          .to(`user:${socket.userId}`)
          .emit("themePreferenceUpdated", payload);
      }
    });

    // START TIMER
    socket.on("startTimer", async (data, ack) => {
      try {
        const callerUserId = socket.userId;
        const callerOrgId = socket.organizationId;

        // Identity invariant: Client data.userId cannot override authenticated identity
        if (data?.userId && normalizeId(data.userId) !== callerUserId) {
          const errMsg = "Access denied: Cannot start timer for another user";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        // Authoritative policy evaluation
        const decision = canMutateTimer(
          socket.authContext,
          { userId: callerUserId, organizationId: callerOrgId },
          "start"
        );
        if (!decision.allowed) {
          socket.emit("timerError", decision.reason);
          if (typeof ack === "function") ack({ error: decision.reason });
          return;
        }

        // Duplicate running timer prevention
        const existing = await timerRepository.findActiveTimerByUser(callerUserId);
        if (existing) {
          const errMsg = "Timer already running";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        // Tenant-scoped Project validation
        const projectId = data?.projectId || data?.project;
        let proj = null;
        if (projectId) {
          proj = await projectRepository.findProjectByIdAndOrganization(projectId, callerOrgId);
          if (!proj) {
            const errMsg = "Project not found in organization";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
        }

        // Tenant-scoped Task validation with soft-deleted exclusion
        const taskId = data?.taskId || data?.task;
        let task = null;
        if (taskId) {
          task = await taskRepository.findOne({ _id: taskId, organization: callerOrgId, deleted: false }, { populateProject: true });
          if (!task) {
            const errMsg = "Task not found in organization";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }

          // Caller can track tasks assigned to them or non-deleted tasks in Default Project
          const taskProjIdForAuth = normalizeId(task.project?._id || task.project || task.projectId);
          const resolvedTaskProject = task.project?.name
            ? task.project
            : (proj && normalizeId(proj._id || proj.id) === taskProjIdForAuth
              ? proj
              : (taskProjIdForAuth ? await projectRepository.findProjectByIdAndOrganization(taskProjIdForAuth, callerOrgId) : null));
          if (!canTrackTask(task, callerUserId, resolvedTaskProject)) {
            const errMsg = "You can only track tasks assigned to you.";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
        }

        // Validate project/task relationship and derive project from task if omitted
        let resolvedProjectId = proj ? normalizeId(proj._id || proj.id) : null;
        if (task) {
          const taskProjId = normalizeId(task.project?._id || task.project || task.projectId);
          if (resolvedProjectId && taskProjId && taskProjId !== resolvedProjectId) {
            const errMsg = "Invalid project/task relationship";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
          if (!resolvedProjectId && taskProjId) {
            const derivedProj = await projectRepository.findProjectByIdAndOrganization(taskProjId, callerOrgId);
            if (!derivedProj) {
              const errMsg = "Project not found in organization";
              socket.emit("timerError", errMsg);
              if (typeof ack === "function") ack({ error: errMsg });
              return;
            }
            resolvedProjectId = normalizeId(derivedProj._id || derivedProj.id);
          }
        }

        // Handle break if applicable
        let closedBreakSessionDate = null;
        const freshUser = await userRepository.findById(callerUserId);
        if (freshUser?.breakStartTime) {
          const breakStart = new Date(freshUser.breakStartTime);
          const breakEnd = new Date();
          const timezone = resolveUserTimezone(freshUser || socket.user, socket);

          if (!Number.isNaN(breakStart.getTime()) && breakEnd > breakStart) {
            const splitResult = await persistBreakAcrossDays({
              userId: callerUserId,
              breakStart,
              breakEnd,
              timezone,
            });
            closedBreakSessionDate = splitResult.lastDate;
            if (splitResult.createdDates.length > 0) {
              await updateSyncStatus(callerUserId);
            }
          }

          await userRepository.findByIdAndUpdate(callerUserId, { breakStartTime: null });
        }

        // Authoritative timer creation for authenticated caller
        const createdTimer = await timerRepository.create({
          user: callerUserId,
          project: resolvedProjectId || null,
          task: taskId || null,
          startTime: new Date(),
          status: "running",
        });

        const timer = await timerRepository.findOne(
          { _id: createdTimer._id },
          { populateProject: true, populateTask: true }
        );

        const activeDate = getDateInTimezone(
          timer?.startTime ? new Date(timer.startTime) : new Date(),
          resolveUserTimezone(freshUser || socket.user, socket)
        );

        if (closedBreakSessionDate) {
          emitSessionUpdated({
            userId: callerUserId,
            organizationId: callerOrgId,
            date: closedBreakSessionDate,
            type: "break-ended",
          });
        }

        socket.emit("timerStarted", timer);
        emitTrackingBroadcast("tracking:started", {
          userId: callerUserId,
          organizationId: callerOrgId,
          status: "running",
          isTracking: true,
          isBreak: false,
          timer,
          date: activeDate,
        });
        if (typeof ack === "function") ack({ success: true, timer });
      } catch (err) {
        if (isDuplicateKeyError(err)) {
          const errMsg = "Timer already running";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }
        console.error("SOCKET startTimer ERROR:", err.message);
        socket.emit("timerError", "Internal error starting timer");
        if (typeof ack === "function") ack({ error: "Internal error starting timer" });
      }
    });

    // SWITCH TASK
    socket.on("switchTask", async (data, ack) => {
      try {
        const callerUserId = socket.userId;
        const callerOrgId = socket.organizationId;

        // Identity invariant: Client data.userId cannot override authenticated identity
        if (data?.userId && normalizeId(data.userId) !== callerUserId) {
          const errMsg = "Access denied: Cannot switch task for another user";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        // Authoritative policy evaluation
        const decision = canMutateTimer(
          socket.authContext,
          { userId: callerUserId, organizationId: callerOrgId },
          "stop"
        );
        if (!decision.allowed) {
          socket.emit("timerError", decision.reason);
          if (typeof ack === "function") ack({ error: decision.reason });
          return;
        }

        // Tenant check for target project
        const projectId = data?.projectId || data?.project;
        let proj = null;
        if (projectId) {
          proj = await projectRepository.findProjectByIdAndOrganization(projectId, callerOrgId);
          if (!proj) {
            const errMsg = "Project not found in organization";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
        }

        // Tenant check for target task
        const taskId = data?.taskId || data?.task;
        let task = null;
        if (taskId) {
          task = await taskRepository.findOne({ _id: taskId, organization: callerOrgId, deleted: false }, { populateProject: true });
          if (!task) {
            const errMsg = "Task not found in organization";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }

          // Caller can track tasks assigned to them or non-deleted tasks in Default Project
          const taskProjIdForAuth = normalizeId(task.project?._id || task.project || task.projectId);
          const resolvedTaskProject = task.project?.name
            ? task.project
            : (proj && normalizeId(proj._id || proj.id) === taskProjIdForAuth
              ? proj
              : (taskProjIdForAuth ? await projectRepository.findProjectByIdAndOrganization(taskProjIdForAuth, callerOrgId) : null));
          if (!canTrackTask(task, callerUserId, resolvedTaskProject)) {
            const errMsg = "You can only track tasks assigned to you.";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
        }

        // Validate project/task relationship and derive project from task if omitted
        let resolvedProjectId = proj ? normalizeId(proj._id || proj.id) : null;
        if (task) {
          const taskProjId = normalizeId(task.project?._id || task.project || task.projectId);
          if (resolvedProjectId && taskProjId && taskProjId !== resolvedProjectId) {
            const errMsg = "Invalid project/task relationship";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
          if (!resolvedProjectId && taskProjId) {
            const derivedProj = await projectRepository.findProjectByIdAndOrganization(taskProjId, callerOrgId);
            if (!derivedProj) {
              const errMsg = "Project not found in organization";
              socket.emit("timerError", errMsg);
              if (typeof ack === "function") ack({ error: errMsg });
              return;
            }
            resolvedProjectId = normalizeId(derivedProj._id || derivedProj.id);
          }
        }

        // Find caller's active running timer (strictly scoped to caller)
        const runningTimer = await timerRepository.findActiveTimerByUser(callerUserId);
        if (!runningTimer) {
          const errMsg = "No active running timer found";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        const endTime = new Date();
        const startTime = runningTimer.startTime ? new Date(runningTimer.startTime) : endTime;
        const duration = Math.max(0, Math.floor((endTime.getTime() - startTime.getTime()) / 1000));

        const switchResult = await runTransaction(async () => {
          // Atomically claim stop transition for current running timer
          const claim = await timerRepository.stopTimerIfRunning(
            runningTimer._id,
            {
              endTime,
              duration,
              status: "stopped",
            },
            {
              userId: callerUserId,
              populateProject: true,
              populateTask: true,
            }
          );

          if (!claim || !claim.claimed || claim.count === 0) {
            return { claimed: false };
          }

          const claimedTimer = claim.timer || runningTimer;
          const claimedStartTime = claimedTimer.startTime ? new Date(claimedTimer.startTime) : startTime;

          const timezone = resolveUserTimezone(socket.user, socket);
          const sessionDate = getDateInTimezone(claimedStartTime, timezone);

          // Save work session
          await sessionRepository.create({
            userId: callerUserId,
            startTime: claimedStartTime,
            endTime,
            duration,
            type: "work",
            date: sessionDate,
          });

          // Authoritatively derive previous interval's tracking project and task from freshly claimed timer
          const trackingProjectCandidate =
            claim.timer && (Object.prototype.hasOwnProperty.call(claim.timer, "project") || Object.prototype.hasOwnProperty.call(claim.timer, "projectId"))
              ? (claim.timer.project !== undefined ? claim.timer.project : claim.timer.projectId)
              : (runningTimer.project ?? runningTimer.projectId);

          const trackingTaskCandidate =
            claim.timer && (Object.prototype.hasOwnProperty.call(claim.timer, "task") || Object.prototype.hasOwnProperty.call(claim.timer, "taskId"))
              ? (claim.timer.task !== undefined ? claim.timer.task : claim.timer.taskId)
              : (runningTimer.task ?? runningTimer.taskId);

          const trackingProjectId = normalizeId(trackingProjectCandidate);
          const trackingTaskId = normalizeId(trackingTaskCandidate);

          // Save project tracking only for task timers
          if (trackingProjectId && trackingTaskId) {
            await ProjectTracking.create({
              user: callerUserId,
              project: trackingProjectId,
              task: trackingTaskId,
              startTime: claimedStartTime,
              endTime,
              duration,
              date: sessionDate,
            });
          }

          // Start new running timer for caller
          const createdTimer = await timerRepository.create({
            user: callerUserId,
            project: resolvedProjectId || null,
            task: taskId || null,
            startTime: new Date(),
            status: "running",
          });

          const newTimer = await timerRepository.findOne(
            { _id: createdTimer._id },
            { populateProject: true, populateTask: true }
          );

          return { claimed: true, newTimer, sessionDate };
        });

        if (!switchResult || !switchResult.claimed) {
          const errMsg = "Active timer is no longer running";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        emitSessionUpdated({
          userId: callerUserId,
          organizationId: callerOrgId,
          date: switchResult.sessionDate,
          type: "task-switched",
        });
        socket.emit("timerStarted", switchResult.newTimer);
        emitTrackingBroadcast("tracking:started", {
          userId: callerUserId,
          organizationId: callerOrgId,
          status: "running",
          isTracking: true,
          isBreak: false,
          timer: switchResult.newTimer,
          date: switchResult.sessionDate,
        });
        if (typeof ack === "function") ack({ success: true, timer: switchResult.newTimer });
      } catch (err) {
        if (isDuplicateKeyError(err)) {
          const errMsg = "Timer already running";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }
        console.error("SOCKET switchTask ERROR:", err.message);
        socket.emit("timerError", "Internal error switching task");
        if (typeof ack === "function") ack({ error: "Internal error switching task" });
      }
    });

    // STOP TIMER
    socket.on("stopTimer", async (data, ack) => {
      try {
        const callerUserId = socket.userId;
        const callerOrgId = socket.organizationId;

        // Identity invariant: Client data.userId cannot override authenticated identity
        if (data?.userId && normalizeId(data.userId) !== callerUserId) {
          const errMsg = "Access denied: Cannot stop timer for another user";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        let timer;
        if (data?.timerId) {
          const targetTimerId = normalizeId(data.timerId);
          // Look up timer strictly scoped to caller
          timer = await timerRepository.findTimerByIdAndUser(targetTimerId, callerUserId);
          if (!timer) {
            // Check if timer exists globally (e.g. belongs to another user) to return explicit denial
            const existsGlobally = await timerRepository.findById(targetTimerId);
            if (existsGlobally) {
              const errMsg = "Access denied: You can only stop your own timer";
              socket.emit("timerError", errMsg);
              if (typeof ack === "function") ack({ error: errMsg });
              return;
            }
            const errMsg = "Timer not found";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
        } else {
          // Find caller's own running timer
          timer = await timerRepository.findActiveTimerByUser(callerUserId);
          if (!timer) {
            if (data?.clearBreak && data?.isBreak === false) {
              const breakEnd = new Date();
              let clearedSessionDate = null;
              const freshUser = await userRepository.findById(callerUserId);
              if (freshUser?.breakStartTime) {
                const breakStart = new Date(freshUser.breakStartTime);
                const timezone = resolveUserTimezone(freshUser || socket.user, socket);
                if (!Number.isNaN(breakStart.getTime()) && breakEnd > breakStart) {
                  const splitResult = await persistBreakAcrossDays({
                    userId: callerUserId,
                    breakStart,
                    breakEnd,
                    timezone,
                  });
                  clearedSessionDate = splitResult.lastDate;
                  if (splitResult.createdDates.length > 0) {
                    await updateSyncStatus(callerUserId);
                  }
                }
                await userRepository.findByIdAndUpdate(callerUserId, {
                  breakStartTime: null,
                });
              }

              const clearedPayload = { isBreak: false, status: "stopped" };
              if (clearedSessionDate) {
                emitSessionUpdated({
                  userId: callerUserId,
                  organizationId: callerOrgId,
                  date: clearedSessionDate,
                  type: "break-ended",
                });
              }
              socket.emit("timerStopped", clearedPayload);
              emitTrackingBroadcast("tracking:stopped", {
                userId: callerUserId,
                organizationId: callerOrgId,
                status: "stopped",
                isTracking: false,
                isBreak: false,
                timer: null,
                date: clearedSessionDate,
              });
              if (typeof ack === "function") ack({ success: true, timer: null, isBreak: false });
              return;
            }

            const errMsg = "No active running timer found";
            socket.emit("timerError", errMsg);
            if (typeof ack === "function") ack({ error: errMsg });
            return;
          }
        }

        if (timer.status === "stopped") {
          const errMsg = "Timer is already stopped";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        // Authoritative policy evaluation
        const decision = canMutateTimer(
          socket.authContext,
          {
            userId: normalizeId(timer.user || timer.userId),
            organizationId: callerOrgId,
          },
          "stop"
        );
        if (!decision.allowed) {
          socket.emit("timerError", decision.reason);
          if (typeof ack === "function") ack({ error: decision.reason });
          return;
        }

        const stopResult = await finalizeStopTimer({
          timer,
          userId: callerUserId,
          organizationId: callerOrgId,
          user: socket.user,
          isBreak: data?.isBreak === true,
          reason: data?.isBreak === true ? "break-started" : "work-stopped",
        });

        if (!stopResult || !stopResult.claimed) {
          const errMsg = "Timer is already stopped";
          socket.emit("timerError", errMsg);
          if (typeof ack === "function") ack({ error: errMsg });
          return;
        }

        socket.emit("timerStopped", stopResult.resultTimer);
        if (typeof ack === "function") {
          ack({
            success: true,
            timer: stopResult.resultTimer,
            isBreak: Boolean(stopResult.isBreak),
          });
        }
      } catch (err) {
        console.error("SOCKET stopTimer ERROR:", err.message);
        socket.emit("timerError", "Internal error stopping timer");
        if (typeof ack === "function") ack({ error: "Internal error stopping timer" });
      }
    });

    socket.on("disconnect", (reason) => {
      console.info("Socket disconnected:", socket.id, "reason:", reason);
      // Clean up socket instance context
      socket.user = null;
      socket.authContext = null;
      socket.userId = null;
      socket.organizationId = null;
    });
  });

  return io;
};

export const getIO = () => io;

export const finalizeStopTimer = async ({
  timer,
  userId,
  organizationId = null,
  user = null,
  deviceId = null,
  endTime = null,
  isBreak = false,
  reason = null,
} = {}) => {
  if (!timer) {
    return { claimed: false };
  }

  const callerUserId = normalizeId(userId || timer.user || timer.userId);
  if (!callerUserId) {
    return { claimed: false };
  }

  const resolvedUser = user || (await userRepository.findById(callerUserId));
  const resolvedOrgId = normalizeId(
    organizationId ||
      resolvedUser?.organization?._id ||
      resolvedUser?.organizationId ||
      resolvedUser?.organization
  );

  const now = new Date();
  const startTime = timer.startTime ? new Date(timer.startTime) : now;
  const candidateEnd = endTime ? new Date(endTime) : now;
  const clampedMs = Number.isNaN(candidateEnd.getTime())
    ? now.getTime()
    : Math.min(now.getTime(), Math.max(startTime.getTime(), candidateEnd.getTime()));
  const resolvedEndTime = new Date(clampedMs);
  const duration = Math.max(
    0,
    Math.floor((resolvedEndTime.getTime() - startTime.getTime()) / 1000)
  );
  const isBreakStop = isBreak === true;

  const stopResult = await runTransaction(async () => {
    const claim = await timerRepository.stopTimerIfRunning(
      timer._id || timer.id,
      {
        endTime: resolvedEndTime,
        duration,
        status: "stopped",
      },
      {
        userId: callerUserId,
        populateProject: true,
        populateTask: true,
      }
    );

    if (!claim || !claim.claimed || claim.count === 0) {
      return { claimed: false };
    }

    const claimedTimer = claim.timer || timer;
    const claimedStartTime = claimedTimer.startTime
      ? new Date(claimedTimer.startTime)
      : startTime;

    const timezone = resolveUserTimezone(resolvedUser, null);
    const sessionDate = getDateInTimezone(claimedStartTime, timezone);

    await sessionRepository.create({
      userId: callerUserId,
      startTime: claimedStartTime,
      endTime: resolvedEndTime,
      duration,
      type: "work",
      date: sessionDate,
    });

    const trackingProjectCandidate =
      claim.timer &&
      (Object.prototype.hasOwnProperty.call(claim.timer, "project") ||
        Object.prototype.hasOwnProperty.call(claim.timer, "projectId"))
        ? claim.timer.project !== undefined
          ? claim.timer.project
          : claim.timer.projectId
        : timer.project ?? timer.projectId;

    const trackingTaskCandidate =
      claim.timer &&
      (Object.prototype.hasOwnProperty.call(claim.timer, "task") ||
        Object.prototype.hasOwnProperty.call(claim.timer, "taskId"))
        ? claim.timer.task !== undefined
          ? claim.timer.task
          : claim.timer.taskId
        : timer.task ?? timer.taskId;

    const trackingProjectId = normalizeId(trackingProjectCandidate);
    const trackingTaskId = normalizeId(trackingTaskCandidate);

    if (trackingProjectId && trackingTaskId) {
      await ProjectTracking.create({
        user: callerUserId,
        project: trackingProjectId,
        task: trackingTaskId,
        startTime: claimedStartTime,
        endTime: resolvedEndTime,
        duration,
        date: sessionDate,
      });
    }

    const userPatch = {
      breakStartTime: isBreakStop ? resolvedEndTime : null,
    };

    if (deviceId && Array.isArray(resolvedUser?.devices)) {
      userPatch.devices = resolvedUser.devices.map((d) =>
        d?.deviceId === deviceId
          ? {
              ...(typeof d.toObject === "function" ? d.toObject() : d),
              isTracking: false,
              lastSync: now,
            }
          : d
      );
    }

    await userRepository.findByIdAndUpdate(callerUserId, userPatch);

    return {
      claimed: true,
      timer: claimedTimer,
      isBreak: isBreakStop,
      sessionDate,
      endTime: resolvedEndTime,
    };
  });

  if (!stopResult || !stopResult.claimed) {
    return { claimed: false };
  }

  await checkDailyWarning(callerUserId);
  await updateSyncStatus(callerUserId);

  const resultTimer = {
    ...stopResult.timer,
    isBreak: Boolean(stopResult.isBreak),
  };

  if (io && callerUserId) {
    io.to(`user:${callerUserId}`).emit("timerStopped", resultTimer);
  }
  emitTrackingBroadcast("tracking:stopped", {
    userId: callerUserId,
    organizationId: resolvedOrgId,
    status: stopResult.isBreak ? "break" : "stopped",
    isTracking: false,
    isBreak: Boolean(stopResult.isBreak),
    timer: stopResult.timer,
    date: stopResult.sessionDate,
    extra: reason ? { reason } : {},
  });
  emitSessionUpdated({
    userId: callerUserId,
    organizationId: resolvedOrgId,
    date: stopResult.sessionDate,
    type: reason || (stopResult.isBreak ? "break-started" : "work-stopped"),
  });

  return {
    claimed: true,
    timer: stopResult.timer,
    resultTimer,
    isBreak: Boolean(stopResult.isBreak),
    sessionDate: stopResult.sessionDate,
    endTime: stopResult.endTime,
  };
};

export const buildRoomTargets = ({ userId = null, organizationId = null } = {}) => {
  const rooms = [];
  const uid = normalizeId(userId);
  const oid = normalizeId(organizationId);
  if (uid) rooms.push(`user:${uid}`);
  if (oid) rooms.push(`organization:${oid}`);
  return rooms;
};

export const emitTrackingBroadcast = (
  eventName,
  {
    userId = null,
    organizationId = null,
    status = null,
    isTracking = false,
    isBreak = false,
    timer = null,
    date = null,
    extra = {},
  } = {}
) => {
  if (!io || !eventName) return;
  const uid = normalizeId(userId);
  const oid = normalizeId(organizationId);
  const rooms = buildRoomTargets({ userId: uid, organizationId: oid });
  if (rooms.length === 0) return;

  const timerObj =
    timer && typeof timer === "object"
      ? typeof timer.toObject === "function"
        ? timer.toObject()
        : timer
      : null;

  const payload = {
    ...(timerObj || {}),
    userId: uid || null,
    organizationId: oid || null,
    status: status || (isTracking ? "running" : isBreak ? "break" : "stopped"),
    isTracking: Boolean(isTracking),
    isBreak: Boolean(isBreak),
    timer: timerObj,
    date: date || null,
    ...extra,
  };

  io.to(rooms).emit(eventName, payload);
};

export const emitSessionUpdated = ({
  userId = null,
  organizationId = null,
  date = null,
  type = null,
  extra = {},
} = {}) => {
  if (!io) return;
  const uid = normalizeId(userId);
  const oid = normalizeId(organizationId);
  const rooms = buildRoomTargets({ userId: uid, organizationId: oid });
  if (rooms.length === 0) return;

  io.to(rooms).emit("session:updated", {
    userId: uid || null,
    organizationId: oid || null,
    ...(date ? { date } : {}),
    ...(type ? { type } : {}),
    ...extra,
  });
};

export const emitUserProfileUpdated = ({
  userId = null,
  organizationId = null,
  reason = "profile-updated",
  user = null,
} = {}) => {
  if (!io) return;
  const uid = normalizeId(userId);
  const oid = normalizeId(organizationId);
  const rooms = buildRoomTargets({ userId: uid, organizationId: oid });
  if (rooms.length === 0) return;

  const payload = {
    userId: uid || null,
    organizationId: oid || null,
    reason,
    ...(user ? { user } : {}),
  };

  io.to(rooms).emit("profile-updated", payload);
  io.to(rooms).emit("user:updated", payload);
};

export const closeSocket = async () => {
  if (io) {
    await new Promise((resolve) => io.close(resolve));
    io = null;
  }
};
