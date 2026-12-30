"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Download, Loader2, RefreshCw, Sparkles, X } from "lucide-react";

export type AppUpdateStatus =
    | "idle"
    | "checking"
    | "available"
    | "not-available"
    | "downloading"
    | "downloaded"
    | "error";

export type AppUpdateState = {
    status: AppUpdateStatus;
    currentVersion?: string | null;
    availableVersion?: string | null;
    progress?:
        | {
            percent: number;
            bytesPerSecond?: number;
            transferred?: number;
            total?: number;
        }
        | number
        | null;
    automaticUpdates?: boolean;
    forceUpdates?: boolean;
    error?: string | null;
    manual?: boolean;
};

export function getUpdateProgressPercent(progress: AppUpdateState["progress"]): number {
    const raw =
        typeof progress === "number"
            ? progress
            : typeof progress?.percent === "number"
                ? progress.percent
                : 0;
    if (!Number.isFinite(raw)) return 0;
    return Math.min(100, Math.max(0, Math.round(raw)));
}

export default function DesktopUpdateBanner() {
    const [updateState, setUpdateState] = useState<AppUpdateState | null>(null);
    const [dismissedKey, setDismissedKey] = useState<string | null>(null);
    const [busyAction, setBusyAction] = useState<"install" | "retry" | null>(null);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const api = window.electronAPI;
        if (!api?.onAppUpdateState) return;

        const unsubscribe = api.onAppUpdateState((nextState) => {
            if (!nextState || typeof nextState !== "object") return;
            setUpdateState(nextState);
            if (nextState.status !== "error") {
                setDismissedKey((prev) => (prev?.startsWith("error:") ? null : prev));
            }
            if (nextState.status !== "downloaded") {
                setBusyAction((prev) => (prev === "install" ? null : prev));
            }
            if (nextState.status !== "checking") {
                setBusyAction((prev) => (prev === "retry" ? null : prev));
            }
        });

        return () => {
            if (typeof unsubscribe === "function") {
                unsubscribe();
            }
        };
    }, []);

    if (!updateState) return null;

    const { status, availableVersion, progress, error, manual } = updateState;

    if (status === "idle" || status === "not-available") {
        return null;
    }

    if (status === "checking" && !manual) {
        return null;
    }

    const versionLabel = availableVersion ? `v${availableVersion}` : "new version";
    const dismissKey =
        status === "error"
            ? `error:${error || "unknown"}`
            : status === "available"
                ? `available:${versionLabel}`
                : null;

    if (dismissKey && dismissedKey === dismissKey) {
        return null;
    }

    const percent = getUpdateProgressPercent(progress);

    const handleInstall = async () => {
        if (typeof window === "undefined" || !window.electronAPI?.installUpdateNow) return;
        setBusyAction("install");
        try {
            const result = await window.electronAPI.installUpdateNow();
            if (result?.state) {
                setUpdateState(result.state);
            }
            if (result?.error) {
                setBusyAction(null);
            }
        } catch {
            setBusyAction(null);
        }
    };

    const handleRetry = async () => {
        if (typeof window === "undefined" || !window.electronAPI?.checkForUpdates) return;
        setBusyAction("retry");
        setDismissedKey(null);
        try {
            const next = await window.electronAPI.checkForUpdates();
            if (next && typeof next === "object") {
                setUpdateState(next);
            }
        } finally {
            setBusyAction(null);
        }
    };

    return (
        <div
            role="status"
            aria-live="polite"
            className="shrink-0 z-30 border-b border-indigo-500/30 bg-slate-900 px-4 py-2 text-xs text-slate-100 shadow-sm"
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    {status === "checking" && (
                        <>
                            <Loader2
                                className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-400 motion-reduce:animate-none"
                                aria-hidden="true"
                            />
                            <span className="font-medium text-slate-200">
                                Checking for updates...
                            </span>
                        </>
                    )}

                    {status === "available" && (
                        <>
                            <Sparkles
                                className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                                aria-hidden="true"
                            />
                            <span className="font-medium text-slate-100">
                                Update {versionLabel} is available
                            </span>
                        </>
                    )}

                    {status === "downloading" && (
                        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                            <Download
                                className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                                aria-hidden="true"
                            />
                            <span className="font-medium text-slate-100">
                                Downloading update {versionLabel} ({percent}%)...
                            </span>
                            <div
                                className="h-1.5 w-28 sm:w-40 overflow-hidden rounded-full bg-slate-700"
                                aria-hidden="true"
                            >
                                <div
                                    className="h-full rounded-full bg-indigo-500 transition-all duration-200"
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {status === "downloaded" && (
                        <>
                            <Sparkles
                                className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                                aria-hidden="true"
                            />
                            <span className="font-medium text-slate-100">
                                Update {versionLabel} ready
                            </span>
                        </>
                    )}

                    {status === "error" && (
                        <>
                            <AlertCircle
                                className="h-3.5 w-3.5 shrink-0 text-rose-400"
                                aria-hidden="true"
                            />
                            <span className="truncate text-slate-200">
                                {error || "Unable to check for desktop updates."}
                            </span>
                        </>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    {status === "downloaded" && (
                        <button
                            type="button"
                            onClick={handleInstall}
                            disabled={busyAction === "install"}
                            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {busyAction === "install" && (
                                <Loader2
                                    className="h-3 w-3 animate-spin motion-reduce:animate-none"
                                    aria-hidden="true"
                                />
                            )}
                            Restart &amp; Install
                        </button>
                    )}

                    {status === "error" && (
                        <button
                            type="button"
                            onClick={handleRetry}
                            disabled={busyAction === "retry"}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <RefreshCw
                                className={`h-3 w-3 ${busyAction === "retry" ? "animate-spin motion-reduce:animate-none" : ""}`}
                                aria-hidden="true"
                            />
                            Retry
                        </button>
                    )}

                    {dismissKey && (
                        <button
                            type="button"
                            onClick={() => setDismissedKey(dismissKey)}
                            aria-label="Dismiss update notification"
                            className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                        >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
