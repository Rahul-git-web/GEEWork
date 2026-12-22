"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    Bell,
    CheckCheck,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Trash2,
} from "lucide-react";

import useNotifications from "@/hooks/useNotifications";
import NotificationItem from "@/components/notifications/NotificationItem";
import type { Notification } from "@/hooks/useNotifications";
import { useOptionalDesktop } from "@/context/DesktopContext";

type Props = {
    onNotificationClick?: (
        notification: Notification,
    ) => void;
};

export default function NotificationList({
    onNotificationClick,
}: Props) {
    const router = useRouter();
    const desktop = useOptionalDesktop();

    const {
        notifications,
        unreadCount,
        loading,
        page,
        totalPages,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        deleteNotifications,
    } = useNotifications();

    const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
    const [isDeleting, setIsDeleting] = useState(false);
    const [confirmingBulkDelete, setConfirmingBulkDelete] = useState(false);

    const visibleSelectedIds = notifications
        .filter((notification) => selectedIds.has(notification._id))
        .map((notification) => notification._id);
    const selectedCount = visibleSelectedIds.length;
    const allSelected =
        notifications.length > 0 && selectedCount === notifications.length;
    const someSelected = selectedCount > 0 && !allSelected;

    const handleNotificationClick = (
        notification: Notification,
    ) => {
        onNotificationClick?.(notification);
    };

    const toggleSelect = (id: string) => {
        setConfirmingBulkDelete(false);
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const toggleSelectAll = () => {
        setConfirmingBulkDelete(false);
        if (allSelected) {
            setSelectedIds(new Set());
            return;
        }
        setSelectedIds(new Set(notifications.map((n) => n._id)));
    };

    const handleSingleDelete = async (id: string) => {
        if (isDeleting) return;
        setIsDeleting(true);
        try {
            const ok = await deleteNotification(id);
            if (ok) {
                setSelectedIds((current) => {
                    if (!current.has(id)) return current;
                    const next = new Set(current);
                    next.delete(id);
                    return next;
                });
                setConfirmingBulkDelete(false);
            }
        } finally {
            setIsDeleting(false);
        }
    };

    const handleBulkDelete = async () => {
        if (isDeleting || visibleSelectedIds.length === 0) return;
        setIsDeleting(true);
        try {
            const ok = await deleteNotifications(visibleSelectedIds);
            if (ok) {
                setSelectedIds(new Set());
                setConfirmingBulkDelete(false);
            }
        } finally {
            setIsDeleting(false);
        }
    };

    const handleBack = () => {
        if (desktop) {
            desktop.setActivePage("dashboard");
            return;
        }

        if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
            return;
        }

        router.push("/dashboard/time-tracking/home");
    };

    const goToPage = (nextPage: number) => {
        if (
            nextPage < 1 ||
            nextPage > totalPages ||
            nextPage === page
        ) {
            return;
        }

        setSelectedIds(new Set());
        setConfirmingBulkDelete(false);
        fetchNotifications(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <div className="flex-1 py-6 sm:py-8 lg:py-10">
            <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
                <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] shadow-sm">

                    <div className="flex flex-col gap-4 border-b border-gray-200 dark:border-[#22324D] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleBack}
                                aria-label="Back"
                                title="Back"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 transition hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white cursor-pointer"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </button>

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-900/30">
                                <Bell className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                            </div>

                            <div>
                                <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Notifications
                                </h1>

                                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                    {unreadCount > 0
                                        ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                                        : "You're all caught up"}
                                </p>
                            </div>
                        </div>

                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={markAllAsRead}
                                className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 transition hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                                <CheckCheck className="h-4 w-4" />
                                Mark all as read
                            </button>
                        )}
                    </div>

                    {!loading && notifications.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-gray-200 dark:border-[#22324D] bg-gray-50/80 dark:bg-[#1E293B]/40 px-4 py-2.5 sm:px-5">
                            <div className="flex items-center gap-3">
                                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700 dark:text-slate-300 select-none">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        ref={(el) => {
                                            if (el) {
                                                el.indeterminate = someSelected;
                                            }
                                        }}
                                        onChange={toggleSelectAll}
                                        disabled={isDeleting}
                                        aria-label="Select all notifications on page"
                                        className="h-4 w-4 cursor-pointer rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                    />
                                    <span>Select all on page</span>
                                </label>

                                {selectedCount > 0 && (
                                    <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums">
                                        {selectedCount} selected
                                    </span>
                                )}
                            </div>

                            {selectedCount > 0 && (
                                <div className="flex items-center gap-2">
                                    {!confirmingBulkDelete ? (
                                        <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() => setConfirmingBulkDelete(true)}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-3 text-xs font-semibold text-rose-700 dark:text-rose-300 transition hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Delete selected ({selectedCount})
                                        </button>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                                                Delete {selectedCount}?
                                            </span>
                                            <button
                                                type="button"
                                                disabled={isDeleting}
                                                onClick={handleBulkDelete}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                                            >
                                                {isDeleting && (
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                )}
                                                Confirm
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isDeleting}
                                                onClick={() => setConfirmingBulkDelete(false)}
                                                className="inline-flex h-8 items-center rounded-lg border border-gray-200 dark:border-slate-700 px-2.5 text-xs font-medium text-gray-600 dark:text-slate-300 transition hover:bg-gray-100 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <div>
                        {loading ? (
                            <div className="flex h-72 items-center justify-center">
                                <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="flex h-72 flex-col items-center justify-center px-6 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                                    <Bell className="h-6 w-6 text-gray-400 dark:text-gray-500" />
                                </div>

                                <h2 className="mt-4 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                    No notifications
                                </h2>

                                <p className="mt-1 max-w-sm text-xs leading-5 text-gray-500 dark:text-gray-400">
                                    Notifications about tasks,
                                    tracking, and other
                                    activity will appear here.
                                </p>
                            </div>
                        ) : (
                            <div>
                                {notifications.map(
                                    (notification) => (
                                        <NotificationItem
                                            key={notification._id}
                                            notification={notification}
                                            onRead={markAsRead}
                                            onClick={
                                                handleNotificationClick
                                            }
                                            selectable
                                            selected={selectedIds.has(notification._id)}
                                            onToggleSelect={toggleSelect}
                                            onDelete={handleSingleDelete}
                                        />
                                    ),
                                )}
                            </div>
                        )}
                    </div>

                    {!loading &&
                        notifications.length > 0 &&
                        totalPages > 1 && (
                            <div className="flex items-center justify-between border-t border-gray-200 dark:border-[#22324D] px-5 py-4 sm:px-7">
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Page {page} of {totalPages}
                                </p>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={page === 1}
                                        onClick={() =>
                                            goToPage(page - 1)
                                        }
                                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 transition hover:bg-gray-50 dark:hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        disabled={
                                            page === totalPages
                                        }
                                        onClick={() =>
                                            goToPage(page + 1)
                                        }
                                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 transition hover:bg-gray-50 dark:hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                </div>
            </div>
        </div>
    );
}