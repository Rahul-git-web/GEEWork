"use client";

import API from "@/api";
import { useRouter } from "next/navigation";
import useDesktopNavigation from "@/hooks/useDesktopNavigation";
import AppUsageChart from "./AppUsageChart";
import { useEffect, useState } from "react";
import { useAppTimezone } from "@/hooks/useAppTimezone";
import { formatDateForApi } from "@/utils/appTimezone";

type Props = {
    userId: string;
    selectedDate: any;
    initialData?: any[];
    onLoaded?: (hasData: boolean, error?: boolean) => void;
    onError?: (err: any) => void;
    onLoading?: (isLoading: boolean) => void;
};

export default function TopAppsPreview({
    userId,
    selectedDate,
    initialData,
    onLoaded,
    onError,
    onLoading,
}: Props) {

    const router = useRouter();
    const { navigateToReport } = useDesktopNavigation();
    const timezone = useAppTimezone();
    const [apps, setApps] = useState<any[]>(initialData || []);

    const date = formatDateForApi(selectedDate, timezone);
    useEffect(() => {
        if (initialData !== undefined) {
            setApps(initialData);
            onLoaded?.(initialData.length > 0, false);
            onLoading?.(false);
            return;
        }

        const fetchApps = async () => {
            onLoading?.(true);
            try {
                const res = await API.get(
                    `/usage/top-apps/${userId}?date=${date}`
                );

                const list = Array.isArray(res.data) ? res.data : [];
                setApps(list);
                onLoaded?.(list.length > 0, false);

            } catch (err) {
                console.error(err);
                onLoaded?.(false, true);
                onError?.(err);
            } finally {
                onLoading?.(false);
            }
        };

        fetchApps();
    }, [userId, date, initialData]);

    const formatTime = (sec: number) => {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);

        return `${h}h ${m}m`;

    };

    return (
        <div className="w-full min-w-0 h-full flex flex-col">
            <div className="flex h-8 items-center justify-between gap-2 mb-2 min-w-0">
                <h3 className="min-w-0 truncate text-sm font-semibold text-gray-900 dark:text-white">
                    Top apps by usage
                </h3>

                <button
                    type="button"
                    title="View all"
                    onClick={() =>
                        navigateToReport("usage", "/dashboard/time-tracking/usage")
                    }
                    className="shrink-0 text-xs font-semibold cursor-pointer text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 border border-indigo-200/80 dark:border-indigo-800/50 rounded px-2.5 py-1 shadow-2xs transition-colors">
                    View all
                </button>
            </div>

            <div className="bg-white dark:bg-slate-800/80 rounded-lg border border-gray-200/70 dark:border-[#22324D] p-2.5 flex-1 min-h-[168px] flex flex-col justify-center">

                <div className="flex items-center gap-2 min-w-0">

                    {/* Chart */}
                    <div className="shrink-0">
                        {apps.length > 0 ? (
                            <AppUsageChart data={apps} />
                        ) : (
                            <div className="w-[82px] h-[82px] shrink-0 flex items-center justify-center text-xs text-gray-400 dark:text-slate-500">
                                No Data
                            </div>
                        )}
                    </div>

                    {/* Apps */}
                    <div className="flex-1 min-w-0">
                        <div className="space-y-1.5 h-[136px] overflow-y-auto overflow-x-hidden pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300/80 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700/80">
                            {apps.length > 0 ? (
                                apps.map((app, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between gap-1.5 min-w-0"
                                    >
                                        <div className="flex items-center min-w-0 flex-1">
                                            <div
                                                className="w-1.5 h-1.5 rounded-full mr-1.5 shrink-0"
                                                style={{
                                                    backgroundColor: app.color || "#36A2EB",
                                                }}
                                            />

                                            <span
                                                className="min-w-0 flex-1 truncate text-xs font-medium text-gray-700 dark:text-slate-200"
                                                title={app.name}
                                            >
                                                {app.name}
                                            </span>
                                        </div>

                                        <span className="shrink-0 text-[11px] font-mono tabular-nums text-gray-500 dark:text-slate-400 whitespace-nowrap">
                                            {formatTime(app.duration)}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-gray-500 dark:text-slate-400 py-4 text-center">
                                    No app usage data available
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}