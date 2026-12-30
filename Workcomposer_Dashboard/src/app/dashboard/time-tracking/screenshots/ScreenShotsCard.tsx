"use client";

import Image from 'next/image';
import {
  Download,
  Camera,
  Clock3,
  Activity,
  ChevronDown,
  Search,
  X,
  Loader2,
} from "lucide-react";
import ScreenshotModal from './ScreenshotModal';
import { useEffect, useState } from 'react';
import API from '@/api';
import ScreenshotDetailsModal from './ScreenshotDetailsModal';
import EmptyRangeBanner from '@/components/time-tracking/EmptyRangeBanner';

type Props = {
  screenshots: any[];
  selectedUsers: any[];
  sortBy: string;
  order: string;
  startDate: string;
  endDate: string;
  timezone?: string;
  users?: any[];
};

function TimelineImage({
  src,
  imageClassName = "object-cover transition-transform duration-200 group-hover:scale-105",
}: {
  src?: string;
  imageClassName?: string;
}) {
  const [error, setError] = useState(false);
  if (!src || error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gray-100 dark:bg-slate-900 text-gray-400 dark:text-slate-500">
        <Camera className="h-5 w-5 opacity-60" />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt="Screenshot"
      fill
      unoptimized
      onError={() => setError(true)}
      className={imageClassName}
    />
  );
}

const getMinutesInTimezone = (date: Date, tz?: string) => {
  if (!tz) {
    return date.getHours() * 60 + date.getMinutes();
  }
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(date);
    const hour = parseInt(parts.find((p) => p.type === "hour")?.value || "0", 10);
    const minute = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
    return hour * 60 + minute;
  } catch {
    return date.getHours() * 60 + date.getMinutes();
  }
};

const getDateKey = (dateStr: string, tz?: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Unknown Date";
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: tz || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    return (dateStr || "").split("T")[0] || "Unknown Date";
  }
};

const formatDisplayDate = (dateKey: string, tz?: string) => {
  try {
    const parts = dateKey.split("-");
    if (parts.length !== 3) return dateKey;
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return dateKey;
    const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("en-US", {
      timeZone: tz || "UTC",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  } catch {
    return dateKey;
  }
};

const getTimeOnDate = (dateKey: string, timeStr: string, tz?: string) => {
  try {
    const dateParts = dateKey.split("-");
    const timeParts = timeStr.split(":");
    if (dateParts.length !== 3 || timeParts.length !== 2) return new Date().getTime();
    const y = Number(dateParts[0]);
    const m = Number(dateParts[1]);
    const d = Number(dateParts[2]);
    const hours = Number(timeParts[0]);
    const minutes = Number(timeParts[1]);
    if (isNaN(y) || isNaN(m) || isNaN(d) || isNaN(hours) || isNaN(minutes)) return new Date().getTime();

    const baseDate = new Date(Date.UTC(y, m - 1, d, hours, minutes, 0));
    if (!tz) return baseDate.getTime();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    }).formatToParts(baseDate);
    const tzYear = parseInt(parts.find((p) => p.type === "year")?.value || `${y}`, 10);
    const tzMonth = parseInt(parts.find((p) => p.type === "month")?.value || `${m}`, 10);
    const tzDay = parseInt(parts.find((p) => p.type === "day")?.value || `${d}`, 10);
    const tzHour = parseInt(parts.find((p) => p.type === "hour")?.value || `${hours}`, 10);
    const tzMinute = parseInt(parts.find((p) => p.type === "minute")?.value || `${minutes}`, 10);

    const wantedUtc = Date.UTC(y, m - 1, d, hours, minutes, 0);
    const actualUtc = Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute, 0);
    const offsetMs = actualUtc - wantedUtc;
    return baseDate.getTime() - offsetMs;
  } catch {
    return new Date().getTime();
  }
};

const getHourBucketInTimezone = (dateStr: string, tz?: string) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    return { hourNum: 0, hourLabel: "12 AM" };
  }

  let hourNum = d.getHours();
  if (tz) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour: "numeric",
        hour12: false,
      }).formatToParts(d);
      const rawHour = parseInt(
        parts.find((p) => p.type === "hour")?.value || `${hourNum}`,
        10
      );
      if (!isNaN(rawHour)) {
        hourNum = rawHour === 24 ? 0 : rawHour;
      }
    } catch {
      // Fallback to local hour
    }
  }

  const normalized = ((hourNum % 24) + 24) % 24;
  const hourLabel =
    normalized === 0
      ? "12 AM"
      : normalized < 12
        ? `${normalized} AM`
        : normalized === 12
          ? "12 PM"
          : `${normalized - 12} PM`;

  return { hourNum: normalized, hourLabel };
};

export default function ScreenshotsCard({
  screenshots,
  selectedUsers,
  sortBy,
  order,
  startDate,
  endDate,
  timezone,
  users: usersProp,
}: Props) {

  const formatScreenshotTime = (time: Date | string | number, userTz?: string) => {
    if (!time) return "--";
    const d = new Date(time);
    if (isNaN(d.getTime())) return "--";
    const tz = userTz || timezone || "UTC";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
      }).format(d);
    } catch {
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
  };

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedShot, setSelectedShot] = useState<any>(null);
  const [timelineShotsList, setTimelineShotsList] = useState<any[]>([]);
  const [timelineModalTz, setTimelineModalTz] = useState<string | undefined>(undefined);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [users, setUsers] = useState<any[]>(usersProp && usersProp.length > 0 ? usersProp : []);
  const [timelineFrom, setTimelineFrom] = useState("");
  const [timelineTo, setTimelineTo] = useState("");
  const [timelinePreset, setTimelinePreset] = useState("all");


  const [search, setSearch] = useState("");

  const [view, setView] = useState("gallery")
  const [isExporting, setIsExporting] = useState(false);

  const [captureFilter, setCaptureFilter] = useState<"captured" | "uncaptured">("captured")

  const groupedScreenshots = screenshots.reduce(
    (acc: any, shot: any) => {
      const email = shot.user?.email || "Unknown User";

      if (!acc[email]) {
        acc[email] = [];
      }

      acc[email].push(shot);

      return acc;
    },
    {}
  );


  const filteredUsers = users.filter((user: any) => {
    const matchesSearch =
      `${user.firstName} ${user.lastName} ${user.email}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesTeam =
      selectedTeams.length === 0 ||
      selectedTeams.includes(
        user.team || "Default team"
      );

    const matchesSelectedUsers =
      selectedUsers.length === 0 ||
      selectedUsers.some((u) => {
        const uId = u._id || u.id;
        const currentId = user._id || user.id;
        return (
          (uId && currentId && String(uId) === String(currentId)) ||
          (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase())
        );
      });

    return matchesSearch && matchesTeam && matchesSelectedUsers;
  });

  const usersWithScreenshots = filteredUsers.map(
    (user: any) => ({
      ...user,
      screenshots: groupedScreenshots[user.email] || [],
    })
  )


  const sortedUsers = [...usersWithScreenshots].sort(
    (a: any, b: any) => {
      let comparison = 0;

      if (sortBy === "name") {
        comparison = `${a.firstName} ${a.lastName}`.localeCompare(
          `${b.firstName} ${b.lastName}`
        );
      }

      if (sortBy === "team") {
        comparison = (a.team || "").localeCompare(
          b.team || ""
        );
      }

      return order === "asc"
        ? comparison
        : -comparison;
    }
  );

  const capturedCount = sortedUsers.filter(
    (user: any) => user.screenshots.length > 0
  ).length;

  const uncapturedCount = sortedUsers.length - capturedCount;

  const finalUsers = sortedUsers.filter(
    (user: any) => {
      if (captureFilter === "captured") {
        return user.screenshots.length > 0;
      }

      return user.screenshots.length === 0;
    }
  );

  useEffect(() => {
    if (usersProp && Array.isArray(usersProp) && usersProp.length > 0) {
      setUsers(usersProp);
      return;
    }
    if (!usersProp) {
      const fetchUsers = async () => {
        try {
          const { data } = await API.get("/users");
          setUsers(Array.isArray(data) ? data : []);
        } catch (err: any) {
          if (err?.response?.status === 403) {
            console.warn("ScreenShotsCard: User list restricted by role permissions.");
          } else {
            console.error("ScreenShotsCard fetchUsers error:", err);
          }
        }
      };
      fetchUsers();
    }
  }, [usersProp]);

  const teams = [
    ...new Set(
      users.map(
        (user: any) =>
          user.team || "Default team"
      )
    ),
  ];

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const userIds = selectedUsers
        .map((user: any) => user._id || user.id)
        .filter(Boolean);

      const response = await API.get(
        "/screenshots/export-zip",
        {
          params: {
            startDate,
            endDate,
            ...(userIds.length > 0
              ? { userIds: userIds.join(",") }
              : {}),
          },
          responseType: "blob",
        }
      );
      const blob = new Blob(
        [response.data],
        { type: "application/zip" }
      );

      if (blob.size === 0) {
        throw new Error(
          "Screenshot export returned an empty ZIP."
        );
      }

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = "screenshots.zip";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(
        "SCREENSHOT EXPORT ERROR:",
        err
      );
    } finally {
      setIsExporting(false);
    }
  };

  const getActivityColor = (score: number) => {
    if (score < 40) return "#EF4444";
    if (score < 70) return "#F59E0B";
    return "#22C55E";
  };

  const getShotTime = (shot: any) => {
    return new Date(shot.capturedAt);
  };

  const timelineFilteredUsers = finalUsers.map((user: any) => {
    const userTz = user.reportTimezone || user.timezone || timezone;
    const filteredShots = user.screenshots.filter((shot: any) => {
      if (!timelineFrom && !timelineTo) {
        return true;
      }

      const date = getShotTime(shot);
      const minutes = getMinutesInTimezone(date, userTz);

      const fromMinutes = timelineFrom
        ? Number(timelineFrom.split(":")[0]) * 60 +
        Number(timelineFrom.split(":")[1])
        : 0;

      const toMinutes = timelineTo
        ? Number(timelineTo.split(":")[0]) * 60 +
        Number(timelineTo.split(":")[1])
        : 1439;

      if (fromMinutes <= toMinutes) {
        return (
          minutes >= fromMinutes &&
          minutes <= toMinutes
        );
      }

      // Overnight range, e.g. 18:00 → 02:00
      return (
        minutes >= fromMinutes ||
        minutes <= toMinutes
      );
    });

    return {
      ...user,
      screenshots: filteredShots,
    };
  });

  const applyTimelinePreset = (preset: string) => {
    setTimelinePreset(preset);

    switch (preset) {
      case "morning":
        setTimelineFrom("06:00");
        setTimelineTo("12:00");
        break;

      case "afternoon":
        setTimelineFrom("12:00");
        setTimelineTo("17:00");
        break;

      case "evening":
        setTimelineFrom("17:00");
        setTimelineTo("22:00");
        break;

      case "workday":
        setTimelineFrom("09:00");
        setTimelineTo("18:00");
        break;

      default:
        setTimelineFrom("");
        setTimelineTo("");
        setTimelinePreset("all");
        break;
    }
  };

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-gray-200 dark:border-[#22324D] border-t-0 rounded-b-xl overflow-hidden shadow-sm">

      {/* Header */}
      <div className="relative bg-white dark:bg-[#0F172A] border-b border-gray-200 dark:border-[#22324D]">

        {/* Main Controls */}
        <div className="px-4 py-2.5">
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">

            {/* Left Controls */}
            <div className="flex flex-row items-center gap-2.5 min-w-0">

              {/* Search */}
              <div className="relative w-[180px] sm:w-[220px] min-w-0 shrink">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search users..."
                  className={`w-full h-9 ${search ? "pl-9 pr-8" : "pl-9 pr-3"} border border-gray-200 dark:border-slate-700/90 rounded-lg text-sm text-gray-700 dark:text-slate-200 bg-white dark:bg-[#1E293B] placeholder:text-gray-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition`}
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700/80 transition cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* View Toggle */}
              <div className="inline-flex h-9 p-0.5 border border-gray-200 dark:border-slate-700/90 rounded-lg bg-gray-100/80 dark:bg-[#1E293B] shrink-0">
                <button
                  type="button"
                  title="Gallery view"
                  aria-pressed={view === "gallery"}
                  onClick={() => setView("gallery")}
                  className={`inline-flex items-center px-3 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${view === "gallery"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-gray-200/80 dark:ring-slate-600/70"
                    : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
                    }`}
                >
                  Gallery
                </button>

                <button
                  type="button"
                  title="Timeline view"
                  aria-pressed={view === "timeline"}
                  onClick={() => setView("timeline")}
                  className={`inline-flex items-center px-3 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${view === "timeline"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-gray-200/80 dark:ring-slate-600/70"
                    : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
                    }`}
                >
                  Timeline
                </button>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">

              {/* Capture Filter */}
              <div className="inline-flex h-9 p-0.5 border border-gray-200 dark:border-slate-700/90 rounded-lg bg-gray-100/90 dark:bg-[#1E293B] shrink-0">
                <button
                  type="button"
                  title="Captured"
                  aria-pressed={captureFilter === "captured"}
                  onClick={() => setCaptureFilter("captured")}
                  className={`inline-flex items-center gap-1.5 px-2.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${captureFilter === "captured"
                    ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs ring-1 ring-emerald-200/80 dark:ring-emerald-700/50"
                    : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
                    }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full bg-emerald-500 ${captureFilter === "captured" ? "opacity-100" : "opacity-60"}`} />
                  <span>Captured</span>
                  <span className="tabular-nums opacity-75">({capturedCount})</span>
                </button>

                <button
                  type="button"
                  title="Uncaptured"
                  aria-pressed={captureFilter === "uncaptured"}
                  onClick={() => setCaptureFilter("uncaptured")}
                  className={`inline-flex items-center gap-1.5 px-2.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${captureFilter === "uncaptured"
                    ? "bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 shadow-xs ring-1 ring-rose-200/80 dark:ring-rose-700/50"
                    : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
                    }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full bg-rose-500 ${captureFilter === "uncaptured" ? "opacity-100" : "opacity-60"}`} />
                  <span>Uncaptured</span>
                  <span className="tabular-nums opacity-75">({uncapturedCount})</span>
                </button>
              </div>

              {/* User Count */}
              <div className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 dark:border-slate-700/90 bg-white dark:bg-[#1E293B] px-3 text-xs font-medium text-gray-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                <span>Users:</span>
                <span className="font-semibold tabular-nums text-gray-900 dark:text-white">{finalUsers.length}</span>
              </div>

              {/* Export */}
              <button
                type="button"
                title={selectedUsers.length > 0 ? "Export screenshots for selected users (ZIP)" : "Export screenshots (ZIP)"}
                disabled={isExporting}
                onClick={handleExport}
                className="inline-flex h-9 items-center gap-1.5 px-3.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed transition shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>{isExporting ? "Exporting..." : "Export"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Timeline Filter */}
        {view === "timeline" && (
          <div className="border-t border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-900/60 px-5 py-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

              {/* Label */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-950/50">
                  <Clock3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-slate-100">
                    Timeline filter
                  </p>

                  <p className="text-[11px] text-gray-500 dark:text-slate-400">
                    Filter screenshots by capture time
                  </p>
                </div>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-2">

                {/* Preset */}
                <div className="relative flex h-[38px] items-center rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
                  <select
                    aria-label="Timeline filter preset"
                    value={timelinePreset}
                    onChange={(e) => applyTimelinePreset(e.target.value)}
                    className="h-full appearance-none bg-transparent pl-3 pr-8 text-sm font-medium text-gray-700 dark:text-slate-200 outline-none cursor-pointer dark:[color-scheme:dark]"
                  >
                    <option value="all" className="dark:bg-slate-800 dark:text-slate-200">All Day</option>
                    <option value="morning" className="dark:bg-slate-800 dark:text-slate-200">Morning</option>
                    <option value="afternoon" className="dark:bg-slate-800 dark:text-slate-200">Afternoon</option>
                    <option value="evening" className="dark:bg-slate-800 dark:text-slate-200">Evening</option>
                    <option value="workday" className="dark:bg-slate-800 dark:text-slate-200">Workday</option>
                    <option value="custom" className="dark:bg-slate-800 dark:text-slate-200">Custom</option>
                  </select>

                  <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-400 dark:text-slate-500" />
                </div>

                {/* From */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                    From
                  </span>

                  <input
                    type="time"
                    value={timelineFrom}
                    onChange={(e) => {
                      setTimelineFrom(e.target.value);
                      setTimelinePreset("custom");
                    }}
                    className="h-[38px] w-[125px] rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-gray-700 dark:text-slate-200 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 dark:[color-scheme:dark]"
                    title="Timeline start time"
                  />
                </div>

                {/* Arrow */}
                <span className="text-gray-400 dark:text-slate-500 text-sm px-1">
                  →
                </span>

                {/* To */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                    To
                  </span>

                  <input
                    type="time"
                    value={timelineTo}
                    onChange={(e) => {
                      setTimelineTo(e.target.value);
                      setTimelinePreset("custom");
                    }}
                    className="h-[38px] w-[125px] rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-gray-700 dark:text-slate-200 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 dark:[color-scheme:dark]"
                    title="Timeline end time"
                  />
                </div>

                {/* Clear */}
                {(timelineFrom || timelineTo) && (
                  <button
                    type="button"
                    onClick={() => applyTimelinePreset("all")}
                    className="h-[38px] rounded-lg px-3 text-xs font-medium text-gray-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-gray-700 dark:hover:text-slate-200 transition"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {(screenshots.length === 0 || (captureFilter === "captured" && finalUsers.length === 0)) && (
        <div className="px-5 pt-5 sm:px-6 sm:pt-6">
          <EmptyRangeBanner
            message="Not seeing any screenshots? Activity may have been captured on other days."
            className="mb-0"
          />
        </div>
      )}

      {/* Cards */}
      {view === "gallery" ? (
        <div className="p-5 sm:p-6">
          {finalUsers.length === 0 ? (
            <div className="min-h-[280px] rounded-2xl border border-dashed border-gray-200 dark:border-[#22324D] bg-gray-50/50 dark:bg-slate-900/40 flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 mb-3">
                <Camera className="w-6 h-6" />
              </div>

              <p className="text-sm font-semibold text-gray-800 dark:text-white">
                {selectedUsers && selectedUsers.length > 0
                  ? `No screenshots captured for ${selectedUsers.map((u: any) => u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email).filter(Boolean).join(", ")}`
                  : captureFilter === "captured"
                    ? "No screenshots captured"
                    : "All users have captured screenshots"}
              </p>

              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 max-w-md">
                {selectedUsers && selectedUsers.length > 0
                  ? "The selected user has no captured screenshots for this day."
                  : captureFilter === "captured"
                    ? "No users have captured screenshots for this range."
                    : "There are no uncaptured users for this range."}
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-4 ${finalUsers.length === 1
                ? "grid-cols-1 max-w-[380px]"
                : finalUsers.length === 2
                  ? "grid-cols-1 sm:grid-cols-2 max-w-[780px]"
                  : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                }`}
            >
              {finalUsers.map((user: any) => {
                const email = user.email;
                const userTz = user.reportTimezone || user.timezone || timezone;
                const userShots = [...(user.screenshots || [])].sort(
                  (a, b) =>
                    new Date(b.capturedAt).getTime() -
                    new Date(a.capturedAt).getTime()
                );

                const latestShot = userShots[0] || null;
                const recentThumbnails = userShots.slice(0, 4);
                const latestScore = Number(latestShot?.activityScore) || 0;
                const avgScore =
                  userShots.length > 0
                    ? Math.round(
                      userShots.reduce(
                        (sum: number, s: any) => sum + (Number(s.activityScore) || 0),
                        0
                      ) / userShots.length
                    )
                    : 0;

                const openUserModal = () => {
                  setSelectedUser({
                    email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    avatar: user.avatar,
                    timezone: userTz,
                    screenshots: userShots,
                  });
                  setShowModal(true);
                };

                const openShotDetails = (shot: any) => {
                  setSelectedShot(shot);
                  setTimelineShotsList(userShots);
                  setTimelineModalTz(userTz);
                };

                return (
                  <div
                    key={email}
                    className="group/card flex flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] shadow-sm transition-all duration-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:shadow-md"
                  >
                    {/* User Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-gray-100 dark:border-[#22324D] bg-gray-50/70 dark:bg-[#1E293B]/60 px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {user.avatar?.trim() ? (
                          <img
                            src={user.avatar}
                            alt={`${user.firstName} ${user.lastName}`}
                            className="h-8 w-8 aspect-square shrink-0 rounded-full object-cover object-center ring-2 ring-white dark:ring-slate-800"
                          />
                        ) : (
                          <div className="flex h-8 w-8 aspect-square shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                            {user.firstName?.charAt(0).toUpperCase() || "U"}
                            {user.lastName?.charAt(0).toUpperCase() || ""}
                          </div>
                        )}

                        <div className="min-w-0">
                          <h3 className="truncate text-[13px] font-semibold leading-tight text-gray-900 dark:text-white">
                            {user.firstName} {user.lastName}
                          </h3>
                          <p className="truncate text-[11px] leading-tight text-gray-500 dark:text-slate-400">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${userShots.length > 0
                          ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-100 dark:border-indigo-800/60"
                          : "bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 border-gray-200 dark:border-slate-700"
                          }`}
                      >
                        {userShots.length > 0
                          ? `${userShots.length} shot${userShots.length !== 1 ? "s" : ""}`
                          : "0 shots"}
                      </span>
                    </div>

                    {/* Latest Screenshot Preview */}
                    <div className="px-3 pt-2.5 shrink-0">
                      {latestShot?.imageUrl ? (
                        <button
                          type="button"
                          onClick={() => openShotDetails(latestShot)}
                          className="group relative block h-[168px] max-h-[168px] w-full aspect-video overflow-hidden rounded-lg border border-gray-200 dark:border-[#22324D] bg-gray-100 dark:bg-slate-900 text-left cursor-pointer"
                        >
                          <TimelineImage
                            key={latestShot.imageUrl}
                            src={latestShot.imageUrl}
                          />

                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />

                          <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                            <Clock3 className="h-3 w-3 text-indigo-300 shrink-0" />
                            <span>{formatScreenshotTime(latestShot.capturedAt, userTz)}</span>
                          </div>

                          <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: getActivityColor(latestScore) }}
                            />
                            <span>{latestScore}%</span>
                          </div>
                        </button>
                      ) : (
                        <div className="h-[168px] max-h-[168px] w-full aspect-video rounded-lg bg-gray-50 dark:bg-slate-900/70 border border-gray-200 dark:border-[#22324D] flex flex-col items-center justify-center px-3 text-center">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 mb-1.5">
                            <Camera className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-medium text-gray-600 dark:text-slate-300">
                            No captures yet
                          </span>
                          <span className="text-[11px] text-gray-400 dark:text-slate-500 mt-0.5">
                            No screenshots recorded for this filter
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Latest Metadata & Filmstrip */}
                    {userShots.length > 0 && (
                      <div className="px-3 pt-2 space-y-1.5 shrink-0">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-1 min-w-0">
                            <Activity className="h-3 w-3 shrink-0 text-indigo-500 dark:text-indigo-400" />
                            <span className="truncate text-[11px] font-semibold text-gray-800 dark:text-slate-100">
                              {latestShot?.appName || "Unknown App"}
                            </span>
                          </div>
                          <span
                            className="truncate max-w-[52%] text-[10px] text-gray-500 dark:text-slate-400"
                            title={latestShot?.windowTitle || undefined}
                          >
                            {latestShot?.windowTitle || "No window title"}
                          </span>
                        </div>

                        {recentThumbnails.length > 1 && (
                          <div className="grid grid-cols-4 gap-1.5">
                            {recentThumbnails.map((shot: any, thumbIdx: number) => {
                              const thumbScore = Number(shot.activityScore) || 0;
                              return (
                                <button
                                  key={shot._id || shot.id || `${email}-thumb-${thumbIdx}`}
                                  type="button"
                                  onClick={() => openShotDetails(shot)}
                                  title={`${shot.appName || "Screenshot"} (${formatScreenshotTime(shot.capturedAt, userTz)})`}
                                  className="group relative block h-10 w-full overflow-hidden rounded-md border border-gray-200 dark:border-[#22324D] bg-gray-100 dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 transition cursor-pointer"
                                >
                                  <TimelineImage src={shot.imageUrl} />
                                  <span
                                    className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full ring-1 ring-slate-950/60"
                                    style={{ backgroundColor: getActivityColor(thumbScore) }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Footer */}
                    <div className="mt-auto px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-600 dark:text-slate-300">
                        {userShots.length > 0 ? (
                          <>
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: getActivityColor(avgScore) }}
                            />
                            <span className="font-medium">
                              {avgScore}% avg activity
                            </span>
                          </>
                        ) : (
                          <span className="text-gray-400 dark:text-slate-500">
                            No activity data
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        title="See all"
                        disabled={!userShots.length}
                        onClick={openUserModal}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition ${userShots.length
                          ? "cursor-pointer bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 dark:text-indigo-300 dark:border-indigo-800/60"
                          : "bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 cursor-not-allowed"
                          }`}
                      >
                        See all
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6 p-5">
          {timelineFilteredUsers.every(
            (user: any) => user.screenshots.length === 0
          ) ? (
            <div className="rounded-2xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] px-6 py-16 text-center shadow-sm">
              <Camera className="mx-auto h-10 w-10 text-gray-300 dark:text-slate-600" />

              <h3 className="mt-4 text-sm font-semibold text-gray-800 dark:text-white">
                No screenshots found
              </h3>

              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Try changing the date, time, or user filters.
              </p>
            </div>
          ) : (
            timelineFilteredUsers.map((user: any, userIdx: number) => {
              const userTz = user.reportTimezone || user.timezone || timezone;
              const userShots = [...(user.screenshots || [])].sort(
                (a: any, b: any) =>
                  new Date(a.capturedAt).getTime() -
                  new Date(b.capturedAt).getTime()
              );

              if (userShots.length === 0) {
                return null;
              }

              // Group shots by calendar date in user's timezone (DEF-111-08)
              const shotsByDate: { [dateKey: string]: any[] } = {};
              userShots.forEach((shot: any) => {
                const dKey = getDateKey(shot.capturedAt, userTz);
                if (!shotsByDate[dKey]) {
                  shotsByDate[dKey] = [];
                }
                shotsByDate[dKey].push(shot);
              });
              const dateKeys = Object.keys(shotsByDate).sort();

              return (
                <div
                  key={user.email}
                  className="overflow-hidden rounded-2xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] shadow-sm"
                >
                  {/* USER HEADER */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-[#22324D] bg-gray-50/70 dark:bg-[#1E293B]/60 px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {user.avatar?.trim() ? (
                        <img
                          src={user.avatar}
                          alt={`${user.firstName} ${user.lastName}`}
                          className="h-10 w-10 aspect-square shrink-0 rounded-full object-cover object-center"
                        />
                      ) : (
                        <div className="flex h-10 w-10 aspect-square shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                          {user.firstName?.charAt(0).toUpperCase() || "U"}
                          {user.lastName?.charAt(0).toUpperCase() || ""}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                          {user.firstName} {user.lastName}
                        </h3>

                        <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 rounded-full bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/50">
                      {userShots.length} screenshot
                      {userShots.length !== 1 ? "s" : ""}
                    </div>
                  </div>

                  {/* DAILY HOURLY SWIMLANES */}
                  <div className="divide-y divide-gray-100 dark:divide-[#22324D]">
                    {dateKeys.map((dateKey) => {
                      const dayShots = shotsByDate[dateKey] || [];
                      if (dayShots.length === 0) return null;

                      const sortedDayShots = [...dayShots].sort(
                        (a: any, b: any) =>
                          new Date(a.capturedAt).getTime() -
                          new Date(b.capturedAt).getTime()
                      );

                      const firstShotTime = new Date(sortedDayShots[0].capturedAt).getTime();
                      const lastShotTime = new Date(sortedDayShots[sortedDayShots.length - 1].capturedAt).getTime();

                      const isOvernightTimeline =
                        !!timelineFrom &&
                        !!timelineTo &&
                        timelineFrom > timelineTo;

                      const dayStart = timelineFrom
                        ? getTimeOnDate(dateKey, timelineFrom, userTz)
                        : firstShotTime;

                      let dayEnd = timelineTo
                        ? getTimeOnDate(dateKey, timelineTo, userTz)
                        : lastShotTime;

                      if (isOvernightTimeline) {
                        dayEnd += 24 * 60 * 60 * 1000;
                      }

                      const hourMap = new Map<
                        number,
                        { hourNum: number; hourLabel: string; shots: any[] }
                      >();
                      sortedDayShots.forEach((shot: any) => {
                        const { hourNum, hourLabel } = getHourBucketInTimezone(
                          shot.capturedAt,
                          userTz
                        );
                        const existing = hourMap.get(hourNum);
                        if (existing) {
                          existing.shots.push(shot);
                        } else {
                          hourMap.set(hourNum, {
                            hourNum,
                            hourLabel,
                            shots: [shot],
                          });
                        }
                      });

                      const hourGroups = Array.from(hourMap.values())
                        .sort((a, b) => a.hourNum - b.hourNum)
                        .map((group) => {
                          const totalActivity = group.shots.reduce(
                            (sum: number, s: any) =>
                              sum + (Number(s.activityScore) || 0),
                            0
                          );
                          const avgActivity = Math.round(
                            totalActivity / group.shots.length
                          );

                          return {
                            ...group,
                            avgActivity,
                            elementId: `timeline-hour-${userIdx}-${dateKey}-${group.hourNum}`,
                          };
                        });

                      return (
                        <div key={dateKey} className="px-5 py-6">
                          {/* Daily Timeline Header */}
                          <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                  {formatDisplayDate(dateKey, userTz)}
                                </p>
                              </div>

                              <p className="mt-0.5 text-sm font-medium text-gray-700 dark:text-slate-200">
                                {sortedDayShots.length} screenshot{sortedDayShots.length !== 1 ? "s" : ""} across {hourGroups.length} hour{hourGroups.length !== 1 ? "s" : ""}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
                              <span className="rounded-md bg-gray-100 dark:bg-[#1E293B] border border-gray-200/70 dark:border-[#22324D] px-2.5 py-1 font-medium text-gray-700 dark:text-slate-200">
                                {formatScreenshotTime(dayStart, userTz)}
                              </span>

                              <span className="text-gray-300 dark:text-slate-500">→</span>

                              <span className="rounded-md bg-gray-100 dark:bg-[#1E293B] border border-gray-200/70 dark:border-[#22324D] px-2.5 py-1 font-medium text-gray-700 dark:text-slate-200">
                                {formatScreenshotTime(dayEnd, userTz)}
                              </span>
                            </div>
                          </div>

                          {/* Quick Jump-to-Hour Pills */}
                          <div className="mb-6 flex flex-wrap items-center gap-2">
                            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                              Hours:
                            </span>
                            {hourGroups.map((group) => (
                              <button
                                key={group.hourNum}
                                type="button"
                                onClick={() => {
                                  document
                                    .getElementById(group.elementId)
                                    ?.scrollIntoView({
                                      behavior: "smooth",
                                      block: "nearest",
                                    });
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-[#22324D] bg-gray-50 dark:bg-[#1E293B] px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-300 transition cursor-pointer"
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: getActivityColor(
                                      group.avgActivity
                                    ),
                                  }}
                                />
                                <span>{group.hourLabel}</span>
                                <span className="text-[11px] text-gray-400 dark:text-slate-400">
                                  ({group.shots.length})
                                </span>
                              </button>
                            ))}
                          </div>

                          {/* Hourly Swimlane List */}
                          <div className="space-y-6">
                            {hourGroups.map((group, groupIdx) => (
                              <div
                                key={group.hourNum}
                                id={group.elementId}
                                className="flex flex-col md:flex-row gap-4 scroll-mt-24"
                              >
                                {/* Time Rail */}
                                <div className="md:w-36 shrink-0 flex md:flex-col items-center md:items-start justify-between md:justify-start gap-2">
                                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                    <Clock3 className="h-3.5 w-3.5 shrink-0" />
                                    <span>{group.hourLabel}</span>
                                  </div>

                                  <div className="flex md:flex-col items-center md:items-start gap-2 md:gap-0.5 text-[11px] text-gray-500 dark:text-slate-400">
                                    <span>
                                      {group.shots.length} screenshot{group.shots.length !== 1 ? "s" : ""}
                                    </span>
                                    <span className="md:hidden text-gray-300 dark:text-slate-600">•</span>
                                    <span className="inline-flex items-center gap-1 font-medium text-gray-600 dark:text-slate-300">
                                      <span
                                        className="h-1.5 w-1.5 rounded-full shrink-0"
                                        style={{
                                          backgroundColor: getActivityColor(
                                            group.avgActivity
                                          ),
                                        }}
                                      />
                                      {group.avgActivity}% avg
                                    </span>
                                  </div>

                                  {groupIdx < hourGroups.length - 1 && (
                                    <div className="hidden md:block ml-4 mt-1 flex-1 w-px min-h-[24px] bg-gradient-to-b from-indigo-300 dark:from-indigo-700/70 to-transparent" />
                                  )}
                                </div>

                                {/* Visual Filmstrip Grid */}
                                <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                  {group.shots.map((shot: any, index: number) => {
                                    const score = Number(shot.activityScore) || 0;
                                    return (
                                      <button
                                        key={shot._id || shot.id || `${group.hourNum}-${index}`}
                                        type="button"
                                        onClick={() => {
                                          setSelectedShot(shot);
                                          setTimelineShotsList(sortedDayShots);
                                          setTimelineModalTz(userTz);
                                        }}
                                        className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-[#22324D] bg-white dark:bg-[#0F172A] text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-500/70 hover:shadow-md cursor-pointer"
                                      >
                                        {/* Thumbnail */}
                                        <div className="relative aspect-video w-full overflow-hidden bg-gray-100 dark:bg-slate-900 border-b border-gray-100 dark:border-[#22324D]">
                                          <TimelineImage src={shot.imageUrl} />

                                          <div className="absolute bottom-2 left-2 rounded-md bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                                            {formatScreenshotTime(shot.capturedAt, userTz)}
                                          </div>

                                          <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                                            <span
                                              className="h-1.5 w-1.5 rounded-full shrink-0"
                                              style={{
                                                backgroundColor: getActivityColor(score),
                                              }}
                                            />
                                            <span>{score}%</span>
                                          </div>
                                        </div>

                                        {/* App & Window Metadata */}
                                        <div className="flex-1 bg-gray-50/80 dark:bg-[#1E293B]/60 px-3 py-2.5 space-y-0.5">
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            <Activity className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                                            <span className="truncate text-xs font-semibold text-gray-800 dark:text-white">
                                              {shot.appName || "Unknown App"}
                                            </span>
                                          </div>

                                          <p
                                            className="truncate text-[11px] text-gray-500 dark:text-slate-400"
                                            title={shot.windowTitle || undefined}
                                          >
                                            {shot.windowTitle || "No window title"}
                                          </p>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Timeline Footer */}
                          <div className="mt-6 flex items-center justify-between border-t border-gray-100 dark:border-[#22324D] pt-3">
                            <div className="flex items-center gap-2 text-[11px] text-gray-400 dark:text-slate-400">
                              <span className="h-2 w-2 rounded-full bg-indigo-500" />
                              Grouped hourly in {userTz || timezone || "local"} timezone
                            </div>

                            <span className="text-[11px] text-gray-400 dark:text-slate-400">
                              Click a screenshot to preview
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {
        showModal && selectedUser && (
          <ScreenshotModal
            key={selectedUser.email}
            user={selectedUser}
            timezone={selectedUser.timezone || timezone}
            onClose={() =>
              setShowModal(false)
            }
          />
        )
      }

      {selectedShot && (
        <ScreenshotDetailsModal
          screenshot={selectedShot}
          currentIndex={Math.max(
            0,
            timelineShotsList.findIndex(
              (s: any) => (s._id || s.id) === (selectedShot._id || selectedShot.id)
            )
          )}
          total={Math.max(1, timelineShotsList.length)}
          timezone={timelineModalTz}
          onPrevious={() => {
            const idx = timelineShotsList.findIndex(
              (s: any) => (s._id || s.id) === (selectedShot._id || selectedShot.id)
            );
            if (idx > 0) {
              setSelectedShot(timelineShotsList[idx - 1]);
            }
          }}
          onNext={() => {
            const idx = timelineShotsList.findIndex(
              (s: any) => (s._id || s.id) === (selectedShot._id || selectedShot.id)
            );
            if (idx >= 0 && idx < timelineShotsList.length - 1) {
              setSelectedShot(timelineShotsList[idx + 1]);
            }
          }}
          onClose={() => {
            setSelectedShot(null);
            setTimelineShotsList([]);
          }}
        />
      )}
    </div >
  );
}