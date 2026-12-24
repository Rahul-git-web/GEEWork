import React, { useId } from "react";

export type GeeWorkLoaderVariant = "inline" | "card" | "overlay" | "fullscreen";
export type GeeWorkLoaderSize = "sm" | "md" | "lg";

export interface GeeWorkLoaderProps {
  variant?: GeeWorkLoaderVariant | undefined;
  size?: GeeWorkLoaderSize | undefined;
  label?: string | undefined;
  subLabel?: string | undefined;
  showWordmark?: boolean | undefined;
  className?: string | undefined;
}

const OUTER_RING_CLASSES: Record<GeeWorkLoaderSize, string> = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-24 w-24",
};

const MARK_SIZE_CLASSES: Record<GeeWorkLoaderSize, string> = {
  sm: "h-7 w-7",
  md: "h-10 w-10",
  lg: "h-14 w-14",
};

const WORDMARK_CLASSES: Record<GeeWorkLoaderSize, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

/**
 * Standalone inline GEEWork SVG mark matching `public/icons/geework-mark.svg`.
 * Uses `useId()` to prevent SVG gradient/clipPath ID collisions when multiple loaders mount.
 */
function GeeWorkSvgMark({ className = "h-10 w-10" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `gw-bg-${uid}`;
  const sheenId = `gw-top-sheen-${uid}`;
  const rimId = `gw-rim-${uid}`;
  const clipId = `gw-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="35%" stopColor="#c7d2fe" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0.22" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="100" height="100" rx="22" ry="22" />
        </clipPath>
      </defs>

      <rect x="0" y="0" width="100" height="100" rx="22" ry="22" fill={`url(#${bgId})`} />

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="100" height="9" fill="#e0e7ff" fillOpacity="0.16" />
        <rect x="0" y="0" width="100" height="36" fill={`url(#${sheenId})`} />
      </g>

      <rect
        x="1.5"
        y="1.5"
        width="97"
        height="97"
        rx="20.5"
        ry="20.5"
        stroke={`url(#${rimId})`}
        strokeWidth="2"
      />

      <path
        d="M64.5 31.5 A24.5 24.5 0 1 0 74.5 53 L56 53"
        stroke="#ffffff"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M49 54.5 L57.5 62.5 L72.5 41.5"
        stroke="#93c5fd"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GeeWorkOrbitalMark({ size = "md" }: { size: GeeWorkLoaderSize }) {
  const uid = useId().replace(/:/g, "");
  const arcGradId = `gw-arc-${uid}`;

  return (
    <div
      className={`relative flex items-center justify-center ${OUTER_RING_CLASSES[size]}`}
    >
      {/* Gentle breathing ambient glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-full bg-indigo-500/20 blur-xl dark:bg-indigo-400/20 animate-pulse motion-reduce:animate-none"
        style={{ animationDuration: "2.4s" }}
      />

      {/* Subtle static track ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full border border-indigo-200/70 dark:border-indigo-500/20"
      />

      {/* Rotating arc ring */}
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full animate-spin motion-reduce:animate-none"
        style={{ animationDuration: "1.35s" }}
      >
        <defs>
          <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="1" />
            <stop offset="65%" stopColor="#3b82f6" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r="46"
          stroke={`url(#${arcGradId})`}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray="195 95"
        />
      </svg>

      {/* Center GEEWork mark */}
      <div className="relative z-10 flex items-center justify-center rounded-2xl shadow-lg shadow-indigo-500/25">
        <GeeWorkSvgMark className={MARK_SIZE_CLASSES[size]} />
      </div>
    </div>
  );
}

/**
 * Animated GEEWork desktop splash / loading indicator.
 * Respects `prefers-reduced-motion` across all CSS/SVG animations.
 */
export function GeeWorkLoader({
  variant = "fullscreen",
  size = "lg",
  label = "Starting GEEWork...",
  subLabel,
  showWordmark = true,
  className = "",
}: GeeWorkLoaderProps) {
  if (variant === "inline") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`inline-flex items-center justify-center gap-3 text-center ${className}`.trim()}
      >
        <GeeWorkOrbitalMark size="sm" />
        {label ? (
          <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
            {label}
          </span>
        ) : null}
      </div>
    );
  }

  const content = (
    <div className="flex flex-col items-center justify-center">
      <GeeWorkOrbitalMark size={size} />

      {showWordmark ? (
        <span
          className={`mt-5 font-mono font-bold tracking-tight text-gray-900 dark:text-white ${WORDMARK_CLASSES[size]}`}
        >
          GEE<span className="text-indigo-600 dark:text-indigo-400">Work</span>
        </span>
      ) : null}

      {label ? (
        <p
          className={`${showWordmark ? "mt-1.5" : "mt-4"} text-sm font-medium text-gray-700 dark:text-slate-200`}
        >
          {label}
        </p>
      ) : null}

      {subLabel ? (
        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
          {subLabel}
        </p>
      ) : null}
    </div>
  );

  if (variant === "overlay") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-white/80 px-6 py-8 text-center backdrop-blur-[2px] transition-colors duration-200 dark:bg-[#090F1D]/80 ${className}`.trim()}
      >
        {content}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex min-h-[260px] w-full items-center justify-center rounded-2xl border border-[var(--surface-border,#e2e8f0)] bg-[var(--surface-bg,#ffffff)] px-6 py-8 text-center transition-colors duration-200 dark:border-[#22324D] dark:bg-[#0F172A] ${className}`.trim()}
      >
        {content}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-screen w-full items-center justify-center bg-[var(--canvas-bg,#f8fafc)] px-4 text-center transition-colors duration-200 dark:bg-[#090F1D] ${className}`.trim()}
    >
      {content}
    </div>
  );
}

export default GeeWorkLoader;
