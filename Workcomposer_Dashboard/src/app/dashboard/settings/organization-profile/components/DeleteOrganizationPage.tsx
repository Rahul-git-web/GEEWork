"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "@/api";
import SettingsLoading from "@/components/settings/SettingsLoading";

const MAX_OTHER_REASON_LENGTH = 500;

const DELETE_REASONS = [
    "I don't need it anymore",
    "It's too expensive",
    "It's too difficult to use",
    "I'm switching to someone else",
    "Other",
] as const;

const REMOVED_DATA_ITEMS = [
    "All users",
    "All projects",
    "All tasks",
    "All teams",
    "Attendance records",
    "Time tracking",
    "Screenshots",
    "Reports",
    "Organization settings",
] as const;

const DeleteOrganizationPage = ({
    onBack,
}: {
    onBack: () => void;
}) => {
    const router = useRouter();

    const [selectedReason, setSelectedReason] = useState("");
    const [otherReason, setOtherReason] = useState("");
    const [organization, setOrganization] = useState({
        name: "",
    });
    const [confirmName, setConfirmName] = useState("");
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);

    useEffect(() => {
        const fetchOrganization = async () => {
            try {
                setPageLoading(true);
                const { data } = await API.get("/organization");
                setOrganization({
                    name: data.name || "",
                });
            } catch (err: any) {
                console.error("DELETE ORGANIZATION PAGE FETCH ERROR:", err);
                toast.error(
                    err.response?.data?.message ||
                        "Failed to load organization."
                );
            } finally {
                setPageLoading(false);
            }
        };

        fetchOrganization();
    }, []);

    const isOtherSelected = selectedReason === "Other";
    const trimmedOtherReason = otherReason.trim();
    const isNameMatched =
        organization.name.trim().length > 0 &&
        confirmName.trim() === organization.name.trim();
    const isReasonValid =
        selectedReason.length > 0 &&
        (!isOtherSelected || trimmedOtherReason.length > 0);
    const canDelete = isReasonValid && isNameMatched;

    const handleDeleteOrganization = async () => {
        if (!canDelete || loading) return;

        try {
            setLoading(true);

            const payload: {
                organizationName: string;
                reason: string;
                customReason?: string;
            } = {
                organizationName: confirmName.trim(),
                reason: selectedReason,
            };

            if (isOtherSelected) {
                payload.customReason = trimmedOtherReason.slice(
                    0,
                    MAX_OTHER_REASON_LENGTH
                );
            }

            await API.delete("/organization", {
                data: payload,
            });

            toast.success("Organization deleted successfully.");

            localStorage.removeItem("workcomposer_access_token");

            const electronAPI =
                typeof window !== "undefined" ? window.electronAPI : null;

            if (electronAPI) {
                await electronAPI.saveToken("", "");
            }

            setTimeout(() => {
                router.replace("/authenticate/login");
            }, 1500);
        } catch (err: any) {
            console.error(err);
            toast.error(
                err.response?.data?.message ||
                    "Failed to delete organization."
            );
        } finally {
            setLoading(false);
        }
    };

    if (pageLoading) {
        return (
            <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
                <SettingsLoading />
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
            <button
                type="button"
                onClick={onBack}
                className="mb-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Back to Organization Profile
            </button>

            <div className="mb-6">
                <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
                    Delete Your Account
                </h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
                    Permanently delete{" "}
                    <span className="font-medium text-gray-900 dark:text-slate-200">
                        {organization.name || "this organization"}
                    </span>{" "}
                    and all associated workspace data.
                </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#22324D] dark:bg-[#0F172A] sm:p-7 space-y-6">
                {/* Danger Alert */}
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50/80 p-4 dark:border-red-900/50 dark:bg-red-950/30"
                >
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400">
                            <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-semibold text-red-800 dark:text-red-300">
                                This action cannot be undone.
                            </h2>
                            <p className="mt-0.5 text-xs text-red-700/90 dark:text-red-400/90">
                                Deleting this organization will permanently remove the following data:
                            </p>
                            <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 md:grid-cols-3">
                                {REMOVED_DATA_ITEMS.map((item) => (
                                    <li
                                        key={item}
                                        className="flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-300"
                                    >
                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500/80" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Deletion Reason */}
                <div className="space-y-3">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                            Why are you deleting this account?
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-slate-400">
                            Select a reason to help us improve GEEWork.
                        </p>
                    </div>

                    <fieldset className="space-y-2.5">
                        <legend className="sr-only">
                            Reason for deleting organization
                        </legend>

                        {DELETE_REASONS.map((reason, idx) => {
                            const id = `delete-reason-${idx + 1}`;
                            const isSelected = selectedReason === reason;

                            return (
                                <label
                                    key={reason}
                                    htmlFor={id}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                                        isSelected
                                            ? "border-indigo-500 bg-indigo-50/70 text-indigo-900 dark:border-indigo-500/80 dark:bg-indigo-950/40 dark:text-indigo-200"
                                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-[#22324D] dark:bg-[#0F172A] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800/50"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        id={id}
                                        name="delete-reason"
                                        checked={isSelected}
                                        onChange={() => setSelectedReason(reason)}
                                        className="h-4 w-4 shrink-0 cursor-pointer accent-indigo-600"
                                    />
                                    <span>{reason}</span>
                                </label>
                            );
                        })}
                    </fieldset>

                    {isOtherSelected && (
                        <div className="pt-1 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <label
                                    htmlFor="delete-other-reason"
                                    className="text-sm font-medium text-gray-800 dark:text-slate-200"
                                >
                                    Please tell us more
                                    <span className="ml-1 text-red-500">*</span>
                                </label>
                                <span className="text-xs tabular-nums text-gray-500 dark:text-slate-400">
                                    {otherReason.length}/{MAX_OTHER_REASON_LENGTH}
                                </span>
                            </div>
                            <textarea
                                id="delete-other-reason"
                                rows={3}
                                maxLength={MAX_OTHER_REASON_LENGTH}
                                value={otherReason}
                                onChange={(e) => setOtherReason(e.target.value)}
                                placeholder="Share why you're deleting this organization..."
                                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                            />
                            {trimmedOtherReason.length === 0 && (
                                <p className="text-xs text-amber-600 dark:text-amber-400">
                                    Please enter a brief reason to continue.
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Confirmation Input */}
                <div className="border-t border-gray-200 pt-6 dark:border-[#22324D]">
                    <label
                        htmlFor="confirm-org-name"
                        className="mb-1.5 block text-sm font-medium text-gray-900 dark:text-white"
                    >
                        Type your organization name to confirm
                    </label>

                    <input
                        id="confirm-org-name"
                        type="text"
                        value={confirmName}
                        onChange={(e) => setConfirmName(e.target.value)}
                        placeholder={organization.name}
                        autoComplete="off"
                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:outline-none focus:ring-2 dark:bg-slate-900/70 dark:text-white dark:placeholder:text-slate-500 ${
                            isNameMatched
                                ? "border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/80"
                                : "border-gray-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400"
                        }`}
                    />

                    <div className="mt-2 flex items-center gap-1.5 text-xs">
                        {isNameMatched ? (
                            <>
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                    Organization name matches.
                                </span>
                            </>
                        ) : (
                            <span className="text-gray-500 dark:text-slate-400">
                                Enter{" "}
                                <strong className="font-semibold text-gray-800 dark:text-slate-200">
                                    {organization.name}
                                </strong>{" "}
                                exactly to enable deletion.
                            </span>
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 dark:border-[#22324D] sm:flex-row sm:items-center sm:justify-end">
                    <button
                        type="button"
                        onClick={onBack}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                        Back
                    </button>
                    <button
                        type="button"
                        onClick={handleDeleteOrganization}
                        disabled={!canDelete || loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-[#0F172A] cursor-pointer"
                    >
                        <Trash2 className="h-4 w-4 shrink-0" />
                        {loading ? "Deleting..." : "Delete Organization"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteOrganizationPage;
