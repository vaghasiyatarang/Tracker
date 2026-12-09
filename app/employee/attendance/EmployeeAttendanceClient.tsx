
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { showToast } from "nextjs-toast-notify";

import {
    attendanceService,
} from "@/services/attendance";

import { getErrorMessage } from "@/lib/api/errors";
import { AttendanceRecord } from "@/types/attendance";

function formatDuration(seconds: number) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    return `${hours}h ${minutes}m`;
}

function getTodayKey() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatTime(value: string | null) {
    if (!value) return "Currently working";

    return new Date(value).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function EmployeeAttendanceClient() {
    const [records, setRecords] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [now, setNow] = useState(Date.now());

    // Fetch attendance history
    const fetchHistory = useCallback(async () => {
        try {
            const response = await attendanceService.getHistory();
            setRecords(response.records || []);
        } catch (error) {
            console.error("Attendance history error:", error);

            showToast.error(getErrorMessage(error), {
                duration: 4000,
                progress: true,
                position: "top-center",
                transition: "fadeIn",
                icon: "",
                sound: true,
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    // Update live working duration
    useEffect(() => {
        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    // Find currently active attendance session
    const activeSession = useMemo(() => {
        return records.find((record) => !record.clockOut) || null;
    }, [records]);

    // Today's working time
    const todaySeconds = useMemo(() => {
        const today = getTodayKey();

        return records
            .filter((record) => record.date === today)
            .reduce((total, record) => {
                const seconds = record.clockOut
                    ? record.totalWorkSeconds
                    : Math.max(
                        0,
                        Math.floor(
                            (now - new Date(record.clockIn).getTime()) / 1000
                        )
                    );

                return total + seconds;
            }, 0);
    }, [records, now]);

    // Average working time over the last 30 days.
    // Average is calculated across days with attendance records.
    const monthlyAverage = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 29);

        const dailyTotals: Record<string, number> = {};

        records.forEach((record) => {
            const recordDate = new Date(`${record.date}T00:00:00`);

            if (recordDate < startDate || recordDate > today) return;

            const seconds = record.clockOut
                ? record.totalWorkSeconds
                : Math.max(
                    0,
                    Math.floor(
                        (now - new Date(record.clockIn).getTime()) / 1000
                    )
                );

            dailyTotals[record.date] =
                (dailyTotals[record.date] || 0) + seconds;
        });

        const days = Object.values(dailyTotals);

        if (!days.length) return 0;

        return Math.floor(
            days.reduce((total, seconds) => total + seconds, 0) / days.length
        );
    }, [records, now]);

    // Clock In
    const handleClockIn = async () => {
        if (submitting || activeSession) return;

        setSubmitting(true);

        try {
            const response = await attendanceService.clockIn();

            showToast.success(
                response?.message || "Clocked in successfully!",
                {
                    duration: 3000,
                    progress: true,
                    position: "top-center",
                    transition: "fadeIn",
                    icon: "",
                    sound: true,
                }
            );

            await fetchHistory();
        } catch (error) {
            console.error("Clock-in error:", error);

            showToast.error(getErrorMessage(error), {
                duration: 4000,
                progress: true,
                position: "top-center",
                transition: "fadeIn",
                icon: "",
                sound: true,
            });
        } finally {
            setSubmitting(false);
        }
    };

    // Clock Out
    const handleClockOut = async () => {
        if (submitting || !activeSession) return;

        setSubmitting(true);

        try {
            const response = await attendanceService.clockOut();

            showToast.success(
                response?.message || "Clocked out successfully!",
                {
                    duration: 3000,
                    progress: true,
                    position: "top-center",
                    transition: "fadeIn",
                    icon: "",
                    sound: true,
                }
            );

            await fetchHistory();
        } catch (error) {
            console.error("Clock-out error:", error);

            showToast.error(getErrorMessage(error), {
                duration: 4000,
                progress: true,
                position: "top-center",
                transition: "fadeIn",
                icon: "",
                sound: true,
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-8 p-8">

            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900">
                    <p className="text-sm text-stone-500 dark:text-neutral-400">
                        Today's Working Hours
                    </p>

                    <h2 className="mt-2 text-3xl font-bold text-stone-950 dark:text-white">
                        {formatDuration(todaySeconds)}
                    </h2>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900">
                    <p className="text-sm text-stone-500 dark:text-neutral-400">
                        Average Daily Hours
                    </p>

                    <h2 className="mt-2 text-3xl font-bold text-stone-950 dark:text-white">
                        {formatDuration(monthlyAverage)}
                    </h2>

                    <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">
                        Last 30 days · Days with attendance
                    </p>
                </div>

            </div>

            {/* Clock In / Clock Out */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">

                <div className="text-center">
                    <p className="text-sm text-stone-500 dark:text-neutral-400">
                        Attendance Status
                    </p>

                    <h2 className="mt-2 text-xl font-semibold text-stone-950 dark:text-white">
                        {activeSession ? "Currently Working" : "Not Working"}
                    </h2>

                    {activeSession && (
                        <p className="mt-2 text-sm text-stone-500 dark:text-neutral-400">
                            Started at {formatTime(activeSession.clockIn)}
                        </p>
                    )}
                </div>

                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">

                    <button
                        type="button"
                        onClick={handleClockIn}
                        disabled={submitting || !!activeSession || loading}
                        className="inline-flex h-11 items-center justify-center rounded-xl bg-teal-700 px-6 text-sm font-medium text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500"
                    >
                        {submitting && !activeSession
                            ? "Processing..."
                            : "Clock In"}
                    </button>

                    <button
                        type="button"
                        onClick={handleClockOut}
                        disabled={submitting || !activeSession || loading}
                        className="inline-flex h-11 items-center justify-center rounded-xl bg-red-500 px-6 text-sm font-medium text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting && activeSession
                            ? "Processing..."
                            : "Clock Out"}
                    </button>

                </div>

            </div>

            {/* Attendance History */}
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">

                <div className="border-b border-stone-200 p-5 dark:border-neutral-800">
                    <h2 className="text-lg font-semibold text-stone-950 dark:text-white">
                        Attendance History
                    </h2>

                    <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
                        Your clock-in and clock-out records
                    </p>
                </div>

                {loading ? (
                    <p className="p-8 text-center text-sm text-stone-500">
                        Loading attendance history...
                    </p>
                ) : records.length === 0 ? (
                    <p className="p-8 text-center text-sm text-stone-500">
                        No attendance records found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">

                            <thead className="bg-stone-50 text-xs text-stone-500 dark:bg-neutral-800 dark:text-neutral-400">
                                <tr>
                                    <th className="px-5 py-3">Date</th>
                                    <th className="px-5 py-3">Clock In</th>
                                    <th className="px-5 py-3">Clock Out</th>
                                    <th className="px-5 py-3">Working Hours</th>
                                    <th className="px-5 py-3">Status</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                                {records.map((record) => {
                                    const seconds = record.clockOut
                                        ? record.totalWorkSeconds
                                        : Math.max(
                                            0,
                                            Math.floor(
                                                (now - new Date(record.clockIn).getTime()) / 1000
                                            )
                                        );

                                    return (
                                        <tr key={record._id}>
                                            <td className="whitespace-nowrap px-5 py-4 text-stone-950 dark:text-white">
                                                {new Date(
                                                    `${record.date}T00:00:00`
                                                ).toLocaleDateString()}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-stone-600 dark:text-neutral-300">
                                                {formatTime(record.clockIn)}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-stone-600 dark:text-neutral-300">
                                                {formatTime(record.clockOut)}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 font-medium text-stone-950 dark:text-white">
                                                {formatDuration(seconds)}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                {record.clockOut ? (
                                                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 dark:bg-neutral-800 dark:text-neutral-300">
                                                        Completed
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-500/10 dark:text-green-400">
                                                        Working
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>

                        </table>
                    </div>
                )}

            </div>

        </div>
    );
}
