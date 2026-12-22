"use client";

import {
    CheckCircle2,
    ClipboardList,
    Clock3,
    Info,
    Trash2,
    UserPlus,
} from "lucide-react";

import type { Notification } from "@/hooks/useNotifications";

type Props = {
    notification: Notification;
    onRead: (id: string) => void;
    onClick?: ((notification: Notification) => void) | undefined;
    selectable?: boolean | undefined;
    selected?: boolean | undefined;
    onToggleSelect?: ((id: string) => void) | undefined;
    onDelete?: ((id: string) => void) | undefined;
};

function getNotificationIcon(type: string) {
    const className = "h-4 w-4 text-indigo-600 dark:text-indigo-400";

    if (type.startsWith("TASK_")) {
        return <ClipboardList className={className} />;
    }

    if (type.startsWith("TRACKING_")) {
        return <Clock3 className={className} />;
    }

    if (
        type === "USER_INVITED" ||
        type === "USER_ADDED"
    ) {
        return <UserPlus className={className} />;
    }

    if (type === "TASK_COMPLETED") {
        return <CheckCircle2 className={className} />;
    }

    return <Info className={className} />;
}

function formatTime(date: string) {
    const value = new Date(date);
    const diff = Date.now() - value.getTime();

    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) {
        return "Just now";
    }

    if (minutes < 60) {
        return `${minutes}m ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours}h ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 7) {
        return `${days}d ago`;
    }

    return value.toLocaleDateString();
}

export default function NotificationItem({
    notification,
    onRead,
    onClick,
    selectable = false,
    selected = false,
    onToggleSelect,
    onDelete,
}: Props) {
    const handleActivate = () => {
        if (!notification.read) {
            onRead(notification._id);
        }

        onClick?.(notification);
    };

    const rowBgClass = selected
        ? "bg-indigo-50/80 dark:bg-indigo-950/35"
        : !notification.read
            ? "bg-indigo-50/50 dark:bg-indigo-950/20"
            : "bg-white dark:bg-[#0F172A]";

    const content = (
        <>
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/40">
                {getNotificationIcon(notification.type)}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <p
                        className={`text-sm ${
                            notification.read
                                ? "font-medium text-gray-700 dark:text-gray-300"
                                : "font-semibold text-gray-900 dark:text-white"
                        }`}
                    >
                        {notification.title}
                    </p>

                    {!notification.read && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                </div>

                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {notification.message}
                </p>

                <p className="mt-2 text-[11px] text-gray-400 dark:text-gray-500">
                    {formatTime(notification.createdAt)}
                </p>
            </div>
        </>
    );

    if (!selectable && !onDelete) {
        return (
            <button
                type="button"
                onClick={handleActivate}
                className={`flex w-full gap-3 border-b border-gray-100 dark:border-gray-800 px-4 py-4 text-left transition hover:bg-gray-50 dark:hover:bg-[#1E293B] ${rowBgClass}`}
            >
                {content}
            </button>
        );
    }

    return (
        <div
            className={`group flex w-full items-start gap-2 border-b border-gray-100 dark:border-gray-800 px-4 py-4 transition hover:bg-gray-50 dark:hover:bg-[#1E293B] ${rowBgClass}`}
        >
            {selectable && (
                <div className="flex h-9 shrink-0 items-center pr-1">
                    <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => onToggleSelect?.(notification._id)}
                        aria-label={`Select notification: ${notification.title}`}
                        className="h-4 w-4 cursor-pointer rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                    />
                </div>
            )}

            <button
                type="button"
                onClick={handleActivate}
                className="flex min-w-0 flex-1 gap-3 text-left cursor-pointer"
            >
                {content}
            </button>

            {onDelete && (
                <button
                    type="button"
                    aria-label="Delete notification"
                    title="Delete notification"
                    onClick={() => onDelete(notification._id)}
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 dark:text-slate-500 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 cursor-pointer"
                >
                    <Trash2 className="h-4 w-4" />
                </button>
            )}
        </div>
    );
}