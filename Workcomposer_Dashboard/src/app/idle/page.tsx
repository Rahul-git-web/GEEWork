"use client";

import { useEffect, useState } from "react";
import WorkComposerLogo from "@/components/common/WorkComposerLogo";

const IDLE_WARNING_SECONDS = 30;
const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function IdlePage() {
  const [countdown, setCountdown] = useState(IDLE_WARNING_SECONDS);

  const clampedSeconds = Math.max(0, Math.min(IDLE_WARNING_SECONDS, countdown));
  const progressRatio = clampedSeconds / IDLE_WARNING_SECONDS;
  const strokeOffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  const isCritical = clampedSeconds <= 5;
  const isWarning = clampedSeconds > 5 && clampedSeconds <= 10;

  const accentColor = isCritical
    ? "#ef4444"
    : isWarning
      ? "#f59e0b"
      : "#6366f1";

  const countdownTextClass = isCritical
    ? "text-rose-600 dark:text-rose-400"
    : isWarning
      ? "text-amber-600 dark:text-amber-400"
      : "text-indigo-600 dark:text-indigo-400";

  const statusPillClass = isCritical
    ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
    : isWarning
      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
      : "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300";

  useEffect(() => {
    if (!window.electronAPI) return;

    const unsubscribe = window.electronAPI.onIdleCountdown(
      (data: { countdown: number }) => {
        setCountdown(Math.max(0, data.countdown));
      },
    );

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (!window.electronAPI) return;

    const unsubscribe = window.electronAPI.onIdleResumed(() => {
      setCountdown(IDLE_WARNING_SECONDS);
    });

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  return (
    <div className="gw-idle-card-shell flex h-screen w-screen items-center justify-center overflow-hidden p-4 select-none">
      <div
        role="alertdialog"
        aria-labelledby="idle-warning-title"
        aria-describedby="idle-warning-desc"
        className="flex h-full w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 text-slate-900 shadow-2xl shadow-black/45 backdrop-blur-xl transition-colors duration-200 dark:border-[#22324D] dark:bg-[#0F172A]/95 dark:text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <WorkComposerLogo size="xs" showText={false} variant="theme" />
            <span className="truncate text-xs font-semibold tracking-tight text-slate-700 dark:text-slate-200">
              GEEWork · Inactivity Alert
            </span>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClass}`}
          >
            {isCritical ? "Break imminent" : "Auto-break"}
          </span>
        </div>

        {/* Body: Ring + Message */}
        <div className="flex items-center gap-4 py-1">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 64 64"
              className="h-16 w-16 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="5"
                className="stroke-slate-200 dark:stroke-slate-700/80"
              />
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                stroke={accentColor}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset,stroke] duration-700 ease-linear motion-reduce:transition-none"
              />
            </svg>
            <span
              className={`absolute text-xl font-bold tabular-nums leading-none ${countdownTextClass}`}
            >
              {clampedSeconds}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <h1
              id="idle-warning-title"
              className="text-base font-bold leading-tight text-slate-900 dark:text-white"
            >
              Are you still working?
            </h1>
            <p
              id="idle-warning-desc"
              className="text-xs leading-relaxed text-slate-600 dark:text-slate-400"
            >
              No activity detected. Switching to break in{" "}
              <span className={`font-semibold tabular-nums ${countdownTextClass}`}>
                {clampedSeconds}s
              </span>{" "}
              unless you confirm below.
            </p>
          </div>
        </div>

        {/* Progress Bar + Action */}
        <div className="space-y-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-[width,background-color] duration-700 ease-linear motion-reduce:transition-none"
              style={{
                width: `${progressRatio * 100}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => window.electronAPI?.resetIdle()}
            className="h-10 w-full cursor-pointer rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.99] dark:focus-visible:ring-offset-[#0F172A] motion-reduce:transition-none"
          >
            Yes, I&apos;m Working
          </button>
        </div>
      </div>
    </div>
  );
}
