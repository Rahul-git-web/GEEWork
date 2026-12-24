import React, { useId } from "react";

export type WorkComposerLogoSize = "xs" | "sm" | "md" | "lg";
export type WorkComposerLogoVariant = "dark" | "theme";

export interface WorkComposerLogoProps {
  size?: WorkComposerLogoSize;
  showText?: boolean;
  variant?: WorkComposerLogoVariant;
  className?: string;
  textClassName?: string;
}

const ICON_SIZE_CLASSES: Record<WorkComposerLogoSize, string> = {
  xs: "w-7 h-7",
  sm: "w-8 h-8",
  md: "w-8 h-8 sm:w-9 sm:h-9",
  lg: "w-11 h-11",
};

const TEXT_SIZE_CLASSES: Record<WorkComposerLogoSize, string> = {
  xs: "text-base",
  sm: "text-lg",
  md: "text-lg sm:text-xl",
  lg: "text-xl sm:text-2xl",
};

/**
 * Shared GEEWork brand mark and monospace wordmark.
 * Exported as `WorkComposerLogo` temporarily for drop-in compatibility across existing importers.
 */
export function WorkComposerLogo({
  size = "md",
  showText = true,
  variant = "dark",
  className = "",
  textClassName = "",
}: WorkComposerLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `gw-logo-bg-${uid}`;
  const sheenId = `gw-logo-sheen-${uid}`;
  const rimId = `gw-logo-rim-${uid}`;
  const clipId = `gw-logo-clip-${uid}`;

  const iconBoxClasses = ICON_SIZE_CLASSES[size];
  const wordmarkSizeClasses = TEXT_SIZE_CLASSES[size];
  const wordmarkColorClasses =
    variant === "theme" ? "text-gray-900 dark:text-white" : "text-white";
  const accentColorClasses =
    variant === "theme"
      ? "text-indigo-600 dark:text-indigo-400"
      : "text-indigo-400";

  return (
    <span
      className={`inline-flex items-center gap-2 sm:gap-3 min-w-0 ${className}`.trim()}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${iconBoxClasses} ${size === "md" || size === "lg" ? "drop-shadow-md" : ""}`.trim()}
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
      {showText && (
        <span
          className={`font-bold tracking-tight font-mono truncate ${wordmarkSizeClasses} ${wordmarkColorClasses} ${textClassName}`.trim()}
        >
          GEE<span className={accentColorClasses}>Work</span>
        </span>
      )}
    </span>
  );
}

export default WorkComposerLogo;
