"use client";

import { useEffect, useRef, useState } from "react";
import API from "@/api";
import toast from "react-hot-toast";
import ConfigurePerUserModal from "../../../../../../components/settings/ConfigurePerUserModal";
import SettingsLoading from "@/components/settings/SettingsLoading";
import {
    getUpdateProgressPercent,
    type AppUpdateState,
} from "@/components/common/DesktopUpdateBanner";
import { Download, Loader2, RefreshCw } from "lucide-react";

type AppUpdateSettings = {
    automaticUpdates: boolean;
    forceUpdates: boolean;
    desktopReleaseEmails: boolean;
};

const AppUpdatePage = () => {

    const [settings, setSettings] = useState<AppUpdateSettings>({
        automaticUpdates: true,
        forceUpdates: false,
        desktopReleaseEmails: false,
    });

    const [loading, setLoading] = useState(true);

    const [updatingSetting, setUpdatingSetting] = useState<string | null>(null);
    const [modalOpen, setModalOpen] = useState(false);

    const [selectedOption, setSelectedOption] = useState<{
        title: string;
        key: "automaticUpdates" | "forceUpdates";
    } | null>(null);

    const [isDesktopApp, setIsDesktopApp] = useState(false);
    const [desktopUpdateState, setDesktopUpdateState] =
        useState<AppUpdateState | null>(null);
    const [checkingDesktopUpdate, setCheckingDesktopUpdate] = useState(false);
    const [installingDesktopUpdate, setInstallingDesktopUpdate] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const api = window.electronAPI;
        if (!api?.onAppUpdateState && !api?.checkForUpdates) return;

        setIsDesktopApp(true);

        if (!api.onAppUpdateState) return;
        const unsubscribe = api.onAppUpdateState((nextState) => {
            if (!nextState || typeof nextState !== "object") return;
            setDesktopUpdateState(nextState);
            if (nextState.status !== "checking") {
                setCheckingDesktopUpdate(false);
            }
            if (nextState.status !== "downloaded") {
                setInstallingDesktopUpdate(false);
            }
        });

        return () => {
            if (typeof unsubscribe === "function") {
                unsubscribe();
            }
        };
    }, []);

    const handleCheckForUpdates = async () => {
        if (typeof window === "undefined" || !window.electronAPI?.checkForUpdates) {
            return;
        }
        setCheckingDesktopUpdate(true);
        try {
            const nextState = await window.electronAPI.checkForUpdates();
            if (nextState && typeof nextState === "object") {
                setDesktopUpdateState(nextState);
            }
        } catch {
            toast.error("Failed to check for desktop updates.");
        } finally {
            setCheckingDesktopUpdate(false);
        }
    };

    const handleInstallUpdate = async () => {
        if (typeof window === "undefined" || !window.electronAPI?.installUpdateNow) {
            return;
        }
        setInstallingDesktopUpdate(true);
        try {
            const result = await window.electronAPI.installUpdateNow();
            if (result?.state && typeof result.state === "object") {
                setDesktopUpdateState(result.state);
            }
            if (result?.error) {
                toast.error(result.error);
                setInstallingDesktopUpdate(false);
            }
        } catch {
            toast.error("Failed to start desktop update.");
            setInstallingDesktopUpdate(false);
        }
    };

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const { data } = await API.get("/organization/app-updates");

                setSettings(data);
            } catch (err) {
                console.error(err);

                toast.error("Failed to load app update settings.");
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, []);

    const handleToggle = async (
        setting: keyof AppUpdateSettings
    ) => {
        const newValue = !settings[setting];

        setSettings((prev) => ({
            ...prev,
            [setting]: newValue,
        }));

        setUpdatingSetting(setting);

        try {
            await API.put("/organization/app-updates", {
                setting,
                enabled: newValue,
            });

            toast.success("App update settings updated.");
        } catch (err: any) {
            console.error("APP UPDATE SETTING ERROR:", err);

            setSettings((prev) => ({
                ...prev,
                [setting]: !newValue,
            }));

            toast.error(
                err.response?.data?.message ||
                "Failed to update app update settings."
            );
        } finally {
            setUpdatingSetting(null);
        }
    };

    type ConfigurableOption = {
        key: "automaticUpdates" | "forceUpdates";
        title: string;
        description: string;
        configure: true;
    };

    type NormalOption = {
        key: "desktopReleaseEmails";
        title: string;
        description: string;
        configure: false;
    };

    const updateOptions: (ConfigurableOption | NormalOption)[] = [
        {
            key: "automaticUpdates",
            title: "Enable Automatic App Updates",
            description:
                "Automatically update the desktop app when a new version is available.",
            configure: true,
        },
        {
            key: "forceUpdates",
            title: "Force Automatic Updates",
            description:
                "Require users to update the desktop app before they can continue using it.",
            configure: true,
        },
        {
            key: "desktopReleaseEmails",
            title: "Stay Updated on Desktop App Releases",
            description:
                "Receive an email whenever a new desktop app version is released.",
            configure: false,
        },
    ];

    if (loading) {
        return (
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                <SettingsLoading />
            </div>
        );
    }

    return (
        <>
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white sm:text-2xl">
                    App Updates
                </h2>

                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    Configure how desktop app updates are managed for your organization.
                </p>

                {isDesktopApp && (() => {
                    const status = desktopUpdateState?.status || "idle";
                    const currentVersion = desktopUpdateState?.currentVersion;
                    const availableVersion = desktopUpdateState?.availableVersion;
                    const progressPercent = getUpdateProgressPercent(
                        desktopUpdateState?.progress ?? null
                    );
                    const isBusyChecking =
                        checkingDesktopUpdate || status === "checking";
                    const isDownloading = status === "downloading";

                    const statusLabel = (() => {
                        switch (status) {
                            case "checking":
                                return "Checking for updates...";
                            case "available":
                                return availableVersion
                                    ? `Update v${availableVersion} is available`
                                    : "A new update is available";
                            case "downloading":
                                return availableVersion
                                    ? `Downloading v${availableVersion} (${progressPercent}%)...`
                                    : `Downloading update (${progressPercent}%)...`;
                            case "downloaded":
                                return availableVersion
                                    ? `Update v${availableVersion} is ready to install`
                                    : "Update is ready to install";
                            case "not-available":
                                return "You are on the latest version";
                            case "error":
                                return "Update check failed";
                            default:
                                return desktopUpdateState?.error
                                    ? "Update check unavailable in development mode"
                                    : "Ready to check for updates";
                        }
                    })();

                    return (
                        <div className="mt-8 rounded-2xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] px-4 py-5 shadow-sm sm:px-6 sm:py-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                            This Desktop App
                                        </h3>
                                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                            {currentVersion
                                                ? `v${currentVersion}`
                                                : "Version unknown"}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        {statusLabel}
                                    </p>
                                    {isDownloading && (
                                        <div className="mt-3 max-w-sm">
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-slate-800">
                                                <div
                                                    className="h-full rounded-full bg-indigo-600 transition-all duration-200"
                                                    style={{ width: `${progressPercent}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                    {desktopUpdateState?.error && (
                                        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                                            {desktopUpdateState.error}
                                        </p>
                                    )}
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                                    {status === "downloaded" && (
                                        <button
                                            type="button"
                                            onClick={handleInstallUpdate}
                                            disabled={installingDesktopUpdate}
                                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {installingDesktopUpdate ? (
                                                <Loader2
                                                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <Download
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            Restart &amp; Install
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleCheckForUpdates}
                                        disabled={isBusyChecking || isDownloading}
                                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                        <RefreshCw
                                            className={`h-4 w-4 ${isBusyChecking ? "animate-spin motion-reduce:animate-none" : ""}`}
                                            aria-hidden="true"
                                        />
                                        {isBusyChecking
                                            ? "Checking..."
                                            : "Check for Updates"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                <div className="mt-8 rounded-2xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] shadow-sm">
                    {updateOptions.map((item, index) => (
                        <div
                            key={item.key}
                            className={`flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6 ${index !== updateOptions.length - 1
                                ? "border-b border-gray-200 dark:border-gray-800"
                                : ""
                                }`}
                        >
                            <div className="min-w-0 max-w-xl">
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                    {item.title}
                                </h3>

                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    {item.description}
                                </p>

                                {item.configure && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!item.configure) return;

                                            const option: ConfigurableOption = item;

                                            setSelectedOption({
                                                title: option.title,
                                                key: option.key,
                                            });

                                            setModalOpen(true);
                                        }}
                                        className="mt-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
                                    >
                                        Configure per user
                                    </button>
                                )}
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                                <button
                                    type="button"
                                    disabled={updatingSetting === item.key}
                                    onClick={() => handleToggle(item.key)}
                                    className={`relative h-7 w-14 rounded-full transition-colors ${settings[item.key]
                                        ? "bg-indigo-600"
                                        : "bg-gray-300 dark:bg-gray-700"
                                        } ${updatingSetting === item.key
                                            ? "opacity-50 cursor-not-allowed"
                                            : ""
                                        }`}
                                >
                                    <span
                                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${settings[item.key]
                                            ? "left-8"
                                            : "left-1"
                                            }`}
                                    />
                                </button>

                                <span className="w-8 text-sm text-gray-600 dark:text-gray-400">
                                    {settings[item.key] ? "On" : "Off"}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {selectedOption && (
                <ConfigurePerUserModal
                    open={modalOpen}
                    onClose={() => setModalOpen(false)}
                    title={selectedOption.title}
                    module="appUpdate"
                    settingKey={selectedOption.key}
                    organizationSetting={settings[selectedOption.key]}
                    options={[]}
                />
            )}
        </>
    )
}

export default AppUpdatePage;
