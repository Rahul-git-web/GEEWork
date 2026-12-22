"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import API from "@/api";
import socket from "@/socket/socket";
import toast from "react-hot-toast";

export type Notification = {
    _id: string;
    recipient: string;
    organization: string;
    type: string;
    title: string;
    message: string;
    entityType?: string | null;
    entityId?: string | null;
    metadata?: Record<string, any>;
    read: boolean;
    readAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

type NotificationResponse = {
    notifications: Notification[];
    unreadCount: number;
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

type DeleteNotificationResponse = {
    message: string;
    unreadCount?: number;
};

type BulkDeleteNotificationsResponse = {
    message: string;
    deletedCount: number;
    unreadCount?: number;
};

type NotificationsChangedDetail = {
    ids?: string[] | undefined;
    unreadCount?: number | undefined;
    sourceId?: symbol | undefined;
};

const NOTIFICATIONS_CHANGED_EVENT = "notifications:changed";

export default function useNotifications() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const activeControllerRef = useRef<AbortController | null>(null);
    const instanceIdRef = useRef<symbol>(Symbol("notifications"));
    const notificationsRef = useRef<Notification[]>(notifications);
    const pageRef = useRef(page);
    const totalPagesRef = useRef(totalPages);

    useEffect(() => {
        notificationsRef.current = notifications;
    }, [notifications]);

    useEffect(() => {
        pageRef.current = page;
    }, [page]);

    useEffect(() => {
        totalPagesRef.current = totalPages;
    }, [totalPages]);

    const fetchNotifications = useCallback(async (
        requestedPage = 1,
        options?: { silent?: boolean },
    ) => {
        activeControllerRef.current?.abort();
        const controller = new AbortController();
        activeControllerRef.current = controller;

        try {
            if (!options?.silent) {
                setLoading(true);
            }

            const { data } =
                await API.get<NotificationResponse>(
                    `/notifications?page=${requestedPage}&limit=20`,
                    { signal: controller.signal },
                );

            if (controller.signal.aborted) {
                return;
            }

            setNotifications(data.notifications);
            setUnreadCount(data.unreadCount);
            setPage(data.pagination.page);
            setTotalPages(data.pagination.totalPages);
        } catch (error: any) {
            if (error?.code === "ERR_CANCELED" || error?.name === "CanceledError") {
                return;
            }
            if (
                error?.code === "ECONNABORTED" ||
                error?.code === "ETIMEDOUT" ||
                error?.message?.toLowerCase().includes("timeout")
            ) {
                console.warn("Notifications fetch timed out:", error?.message);
                return;
            }
            console.error(
                "FETCH NOTIFICATIONS ERROR:",
                error,
            );
        } finally {
            if (activeControllerRef.current === controller) {
                setLoading(false);
            }
        }
    }, []);

    const markAsRead = useCallback(
        async (id: string) => {
            try {
                await API.patch(
                    `/notifications/${id}/read`,
                );

                setNotifications((current) =>
                    current.map((notification) =>
                        notification._id === id
                            ? {
                                ...notification,
                                read: true,
                                readAt: new Date().toISOString(),
                            }
                            : notification,
                    ),
                );

                setUnreadCount((count) =>
                    Math.max(count - 1, 0),
                );
            } catch (error: any) {
                console.error(
                    "MARK NOTIFICATION READ ERROR:",
                    error,
                );

                toast.error(
                    "Failed to update notification.",
                );
            }
        },
        [],
    );

    const markAllAsRead = useCallback(async () => {
        try {
            await API.patch(
                "/notifications/read-all",
            );

            setNotifications((current) =>
                current.map((notification) => ({
                    ...notification,
                    read: true,
                    readAt:
                        notification.readAt ??
                        new Date().toISOString(),
                })),
            );

            setUnreadCount(0);
        } catch (error: any) {
            console.error(
                "MARK ALL NOTIFICATIONS READ ERROR:",
                error,
            );

            toast.error(
                "Failed to mark notifications as read.",
            );
        }
    }, []);

    const deleteNotification = useCallback(
        async (id: string): Promise<boolean> => {
            try {
                const { data } = await API.delete<DeleteNotificationResponse>(
                    `/notifications/${id}`,
                );

                const currentItems = notificationsRef.current;
                const target = currentItems.find((item) => item._id === id);
                const remaining = currentItems.filter((item) => item._id !== id);

                setNotifications(remaining);

                if (typeof data?.unreadCount === "number") {
                    setUnreadCount(data.unreadCount);
                } else if (target && !target.read) {
                    setUnreadCount((count) => Math.max(count - 1, 0));
                }

                if (typeof window !== "undefined") {
                    window.dispatchEvent(
                        new CustomEvent<NotificationsChangedDetail>(
                            NOTIFICATIONS_CHANGED_EVENT,
                            {
                                detail: {
                                    ids: [id],
                                    unreadCount: data?.unreadCount,
                                    sourceId: instanceIdRef.current,
                                },
                            },
                        ),
                    );
                }

                if (remaining.length === 0 && pageRef.current > 1) {
                    const nextPage =
                        pageRef.current >= totalPagesRef.current
                            ? pageRef.current - 1
                            : pageRef.current;
                    await fetchNotifications(nextPage);
                }

                return true;
            } catch (error: any) {
                console.error("DELETE NOTIFICATION ERROR:", error);

                toast.error("Failed to delete notification.");
                return false;
            }
        },
        [fetchNotifications],
    );

    const deleteNotifications = useCallback(
        async (ids: string[]): Promise<boolean> => {
            const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
            if (uniqueIds.length === 0) {
                return false;
            }

            try {
                const { data } = await API.post<BulkDeleteNotificationsResponse>(
                    "/notifications/bulk-delete",
                    { ids: uniqueIds },
                );

                const idSet = new Set(uniqueIds);
                const currentItems = notificationsRef.current;
                const removedUnreadCount = currentItems.filter(
                    (item) => idSet.has(item._id) && !item.read,
                ).length;
                const remaining = currentItems.filter(
                    (item) => !idSet.has(item._id),
                );

                setNotifications(remaining);

                if (typeof data?.unreadCount === "number") {
                    setUnreadCount(data.unreadCount);
                } else if (removedUnreadCount > 0) {
                    setUnreadCount((count) =>
                        Math.max(count - removedUnreadCount, 0),
                    );
                }

                if (typeof window !== "undefined") {
                    window.dispatchEvent(
                        new CustomEvent<NotificationsChangedDetail>(
                            NOTIFICATIONS_CHANGED_EVENT,
                            {
                                detail: {
                                    ids: uniqueIds,
                                    unreadCount: data?.unreadCount,
                                    sourceId: instanceIdRef.current,
                                },
                            },
                        ),
                    );
                }

                if (remaining.length === 0 && pageRef.current > 1) {
                    const nextPage =
                        pageRef.current >= totalPagesRef.current
                            ? pageRef.current - 1
                            : pageRef.current;
                    await fetchNotifications(nextPage);
                } else if (remaining.length === 0 && totalPagesRef.current > 1) {
                    await fetchNotifications(1);
                }

                return true;
            } catch (error: any) {
                console.error("BULK DELETE NOTIFICATIONS ERROR:", error);

                toast.error("Failed to delete selected notifications.");
                return false;
            }
        },
        [fetchNotifications],
    );

    useEffect(() => {
        const handleNotificationsChanged = (event: Event) => {
            const detail = (
                event as CustomEvent<NotificationsChangedDetail>
            ).detail;

            if (detail?.sourceId === instanceIdRef.current) {
                return;
            }

            if (detail?.ids && detail.ids.length > 0) {
                const idSet = new Set(detail.ids);
                setNotifications((current) =>
                    current.filter((item) => !idSet.has(item._id)),
                );
            }

            if (typeof detail?.unreadCount === "number") {
                setUnreadCount(detail.unreadCount);
            }

            void fetchNotifications(pageRef.current, { silent: true });
        };

        window.addEventListener(
            NOTIFICATIONS_CHANGED_EVENT,
            handleNotificationsChanged,
        );

        return () => {
            window.removeEventListener(
                NOTIFICATIONS_CHANGED_EVENT,
                handleNotificationsChanged,
            );
        };
    }, [fetchNotifications]);

    useEffect(() => {
        fetchNotifications();
        return () => {
            activeControllerRef.current?.abort();
        };
    }, [fetchNotifications]);

    useEffect(() => {
        const handleNewNotification = (
            notification: Notification,
        ) => {
            setNotifications((current) => {
                const exists = current.some(
                    (item) =>
                        item._id === notification._id,
                );

                if (exists) {
                    return current;
                }

                return [
                    notification,
                    ...current,
                ].slice(0, 20);
            });

            if (!notification.read) {
                setUnreadCount((count) => count + 1);
            }
        };

        socket.on(
            "notification:new",
            handleNewNotification,
        );

        return () => {
            socket.off(
                "notification:new",
                handleNewNotification,
            );
        };
    }, []);

    return {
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
    };
}