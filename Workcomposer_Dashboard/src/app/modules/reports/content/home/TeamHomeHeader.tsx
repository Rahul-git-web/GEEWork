"use client";

import React, { useMemo } from "react";
import { useDashboard } from "@/context/DashboardContext";
import { getReportAccessLabel } from "@/utils/reportAccess";
import {
  HiOutlineBuildingOffice2,
  HiOutlineShieldCheck,
  HiArrowPath,
} from "react-icons/hi2";

export interface TeamHomeHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
  disabled?: boolean;
}

export default function TeamHomeHeader({
  onRefresh,
  isRefreshing = false,
  disabled = false,
}: TeamHomeHeaderProps) {
  const { user } = useDashboard();

  // 1. Resolve workspace identity from existing context without fabricating values
  const workspaceName = useMemo(() => {
    return user?.organization?.name || undefined;
  }, [user]);

  // 2. Resolve display scope
  const reportAccessLabel = useMemo(() => {
    return getReportAccessLabel(user);
  }, [user]);

  return (
    <div className="w-full rounded-2xl border border-gray-200/80 dark:border-[#22324D] bg-white dark:bg-[#0F172A] px-4 py-2.5 shadow-xs transition-colors duration-200">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Compact Workspace Metadata Strip */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {workspaceName && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-50 dark:bg-[#1E293B]/70 text-gray-800 dark:text-slate-200 border border-gray-200/80 dark:border-[#22324D]">
              <HiOutlineBuildingOffice2 className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
              <span className="truncate max-w-[200px]">{workspaceName}</span>
            </span>
          )}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-[#1E293B]/70 border border-gray-200/80 dark:border-[#22324D] text-[11px]">
            <HiOutlineShieldCheck className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
            <span className="text-gray-500 dark:text-slate-400 font-medium">Scope:</span>
            <span className="font-semibold text-gray-900 dark:text-white uppercase">
              {reportAccessLabel}
            </span>
          </div>
          <span className="hidden lg:inline text-xs text-gray-400 dark:text-slate-500 pl-1">
            Live team operations &amp; daily summary
          </span>
        </div>

        {/* Right: Unified Refresh Action */}
        {onRefresh && (
          <button
            type="button"
            data-testid="team-home-refresh-btn"
            onClick={disabled ? undefined : onRefresh}
            disabled={disabled || isRefreshing}
            aria-disabled={disabled || isRefreshing}
            title={
              disabled
                ? "Team metrics refresh is currently unavailable"
                : "Refresh team dashboard"
            }
            aria-label="Refresh team dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200/80 dark:border-[#22324D] bg-white dark:bg-[#1E293B]/70 hover:bg-gray-50 dark:hover:bg-[#1E293B] text-gray-700 dark:text-slate-200 transition-colors shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <HiArrowPath
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin motion-reduce:animate-none text-indigo-600 dark:text-indigo-400" : ""}`}
            />
            <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        )}
      </div>
    </div>
  );
}

