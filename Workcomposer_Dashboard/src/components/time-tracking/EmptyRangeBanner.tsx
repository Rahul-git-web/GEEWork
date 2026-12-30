"use client";

import { useContext } from "react";
import { Info } from "lucide-react";
import TimeTrackingContext from "@/context/TimeTrackingContext";
import { addDaysInTimezone } from "@/utils/appTimezone";

type EmptyRangeBannerProps = {
    message: string;
    onSelectRange?: (days: number) => void;
    className?: string;
    dataTest?: string;
};

export default function EmptyRangeBanner({
    message,
    onSelectRange,
    className = "mb-5",
    dataTest,
}: EmptyRangeBannerProps) {
    const timeTracking = useContext(TimeTrackingContext);
    const canSelectRange = Boolean(onSelectRange || timeTracking?.setReportRange);

    const handleQuickRange = (days: number) => {
        if (onSelectRange) {
            onSelectRange(days);
            return;
        }

        if (!timeTracking?.setReportRange) {
            return;
        }

        try {
            const end = new Date();
            const start = addDaysInTimezone(
                end,
                -(days - 1),
                timeTracking.timezone
            );
            timeTracking.setReportRange({
                type: `${days} Days`,
                startDate: start,
                endDate: end,
            });
        } catch (err) {
            console.error("Failed to apply quick range:", err);
        }
    };

    return (
        <div
            data-test={dataTest}
            className={`${className} p-4 rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs`}
        >
            <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-blue-900 dark:text-blue-200">
                    {message}
                </span>
            </div>

            {canSelectRange && (
                <div className="flex items-center gap-2 self-start sm:self-auto flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => handleQuickRange(7)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-[#1E293B] text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shadow-2xs hover:bg-indigo-50 dark:hover:bg-indigo-900/40 transition-colors cursor-pointer"
                    >
                        View last 7 days
                    </button>
                    <button
                        type="button"
                        onClick={() => handleQuickRange(30)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-[#1E293B] text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shadow-2xs hover:bg-indigo-50 dark:hover:bg-indigo-900/40 transition-colors cursor-pointer"
                    >
                        View last 30 days
                    </button>
                </div>
            )}
        </div>
    );
}
