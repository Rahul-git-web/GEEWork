"use client";

import { useEffect, useState } from "react";
import WorkComposerLogo from "@/components/common/WorkComposerLogo";

const IDLE_WARNING_SECONDS = 30;
const RING_RADIUS = 40;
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
    ? "text-rose-400"
    : isWarning
      ? "text-amber-400"
      : "text-indigo-400";

  const badgeClass = isCritical
    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
    : isWarning
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300";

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
        className="flex h-full w-full flex-col justify-between rounded-2xl border border-slate-700/80 bg-[#0F172A] px-7 py-7 text-white shadow-2xl shadow-black/50"
      >
        {/* Top Row */}
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <WorkComposerLogo size="xs" showText={false} variant="dark" />
            <span className="truncate text-sm font-semibold tracking-tight text-slate-100">
              Inactivity Alert
            </span>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${badgeClass}`}
          >
            {clampedSeconds}s remaining
          </span>
        </div>

        {/* Center Stack */}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 96 96"
              className="h-24 w-24 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="48"
                cy="48"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="7"
                className="stroke-slate-700/80"
              />
              <circle
                cx="48"
                cy="48"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                stroke={accentColor}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset,stroke] duration-700 ease-linear motion-reduce:transition-none"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span
                className={`text-3xl font-bold tabular-nums leading-none ${countdownTextClass}`}
              >
                {clampedSeconds}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                sec
              </span>
            </div>
          </div>

          <div className="max-w-sm space-y-1.5">
            <h1
              id="idle-warning-title"
              className="text-xl font-semibold leading-tight text-white"
            >
              Are you still working?
            </h1>
            <p
              id="idle-warning-desc"
              className="text-xs leading-relaxed text-slate-400"
            >
              No activity detected. Confirm below to keep tracking, or your
              session will switch to break automatically.
            </p>
          </div>

          <div className="w-full max-w-xs pt-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-[width,background-color] duration-700 ease-linear motion-reduce:transition-none"
                style={{
                  width: `${progressRatio * 100}%`,
                  backgroundColor: accentColor,
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom Row (ALWAYS visible) */}
        <button
          type="button"
          onClick={() => window.electronAPI?.resetIdle()}
          className="h-11 w-full shrink-0 cursor-pointer rounded-xl bg-indigo-600 text-sm font-medium text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] active:scale-[0.99] motion-reduce:transition-none"
        >
          Yes, I&apos;m Working
        </button>
      </div>
    </div>
  );
}
