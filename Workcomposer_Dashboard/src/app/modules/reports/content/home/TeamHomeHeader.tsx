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

  // 3. User display name
  const displayName = useMemo(() => {
    if (user?.firstName) {
      return `${user.firstName} ${user.lastName || ""}`.trim();
    }
    return user?.name || "Manager";
  }, [user]);

  return (
    <div className="w-full rounded-xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] px-4 py-3 shadow-xs transition-colors duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Compact Team Home Context */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h1 className="text-base font-bold text-gray-900 dark:text-white tracking-tight">
            Team Home
          </h1>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">
            Team Mode
          </span>
          {workspaceName && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700">
              <HiOutlineBuildingOffice2 className="w-3 h-3 text-gray-500 dark:text-slate-400 shrink-0" />
              <span className="truncate max-w-[180px]">{workspaceName}</span>
            </span>
          )}
          <span className="hidden xl:inline text-xs text-gray-400 dark:text-slate-500 pl-1">
            Operational management &amp; team activity
          </span>
        </div>

        {/* Right: Scope Badge & Refresh Action */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-[#1E293B]/70 border border-gray-200/80 dark:border-[#22324D] text-[11px]">
            <HiOutlineShieldCheck className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
            <span className="text-gray-500 dark:text-slate-400 font-medium">Scope:</span>
            <span className="font-semibold text-gray-900 dark:text-white uppercase">
              {reportAccessLabel}
            </span>
          </div>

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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#1E293B]/70 hover:bg-gray-50 dark:hover:bg-[#1E293B] text-gray-700 dark:text-slate-200 transition-colors shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <HiArrowPath
                className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-indigo-600 dark:text-indigo-400" : ""}`}
              />
              <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

