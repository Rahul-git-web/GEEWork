"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import API from "@/api";
import AttendanceCard from "./AttendanceCard";
import { useTimeTracking } from "@/context/TimeTrackingContext";
import { formatDateForApi } from "@/utils/appTimezone";
import WorkComposerLoader from "@/components/loading/WorkComposerLoader";

export default function Page() {
    const {
        reportRange,
        setReportRange,
        selectedTeams,
        selectedUsers,
        sortBy,
        order,
        refreshKey,
        isRefreshing,
        timezone,
        setLastSyncedAt,
    } = useTimeTracking();

    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const requestIdRef = useRef(0);

    useEffect(() => {
        const fetchAllUsers = async () => {
            try {
                const { data } = await API.get("/users/all-users");
                setAllUsers(data);
            } catch (error) {
                console.error("FAILED TO FETCH USERS:", error);
            }
        };

        fetchAllUsers();
    }, []);

    const fetchAttendance = useCallback(
        async (options?: { silent?: boolean }) => {
            const silent = Boolean(options?.silent);
            const requestId = ++requestIdRef.current;

            try {
                if (!silent) {
                    setLoading(true);
                }

                const startDate = formatDateForApi(
                    reportRange.startDate,
                    timezone
                );

                const endDate = formatDateForApi(
                    reportRange.endDate,
                    timezone
                );

                // Convert team objects OR string IDs into IDs
                const teamIds = selectedTeams
                    .map((team: any) =>
                        typeof team === "string"
                            ? team
                            : team?._id
                    )
                    .filter(Boolean);

                // Convert selected users into IDs
                const userIds = selectedUsers
                    .map((user: any) =>
                        typeof user === "string"
                            ? user
                            : user?._id
                    )
                    .filter(Boolean);

                const params = {
                    startDate,
                    endDate,
                    users: userIds.join(","),
                    teams: teamIds.join(","),
                    sortBy,
                    order,
                };

                const { data } = await API.get(
                    "/attendance",
                    {
                        params,
                    }
                );

                if (requestId !== requestIdRef.current) return;

                setUsers(Array.isArray(data) ? data : []);
                setLastSyncedAt?.(new Date());
            } catch (error: any) {
                if (requestId !== requestIdRef.current) return;
                if (!silent) {
                    setUsers([]);
                }
            } finally {
                if (!silent && requestId === requestIdRef.current) {
                    setLoading(false);
                }
            }
        },
        [
            reportRange.startDate,
            reportRange.endDate,
            selectedUsers,
            selectedTeams,
            sortBy,
            order,
            timezone,
            setLastSyncedAt,
        ]
    );

    useEffect(() => {
        void fetchAttendance({ silent: false });
    }, [fetchAttendance, reportRange.type, refreshKey]);

    const todayStr = formatDateForApi(new Date(), timezone);
    const startDateStr = formatDateForApi(reportRange.startDate, timezone);
    const endDateStr = formatDateForApi(reportRange.endDate, timezone);
    const isViewingToday =
        startDateStr === todayStr && endDateStr === todayStr;

    useEffect(() => {
        if (!isViewingToday) return;

        const intervalId = window.setInterval(() => {
            void fetchAttendance({ silent: true });
        }, 60_000);

        return () => window.clearInterval(intervalId);
    }, [isViewingToday, fetchAttendance]);

    return (
        <>
            {loading || isRefreshing ? (
                <WorkComposerLoader
                    variant="card"
                    label="Fetching content..."
                    subLabel="Please wait while we update the attendance"
                    className="min-h-[300px] rounded-lg"
                />
            ) : (
                <AttendanceCard
                    users={users}
                    allUsers={allUsers}
                    reportRange={reportRange}
                    selectedUsers={selectedUsers}
                    selectedTeams={selectedTeams}
                />
            )}
        </>
    );
}