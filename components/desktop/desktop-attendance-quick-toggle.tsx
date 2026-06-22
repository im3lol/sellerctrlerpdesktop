"use client";

import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { formatHMS } from "@/components/attendance/format";

const STORAGE_KEY = "sellerctrl.desktop.work-start";

export function DesktopAttendanceQuickToggle() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = Number(window.localStorage.getItem(STORAGE_KEY));
      if (Number.isFinite(stored) && stored > 0) setStartedAt(stored);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!startedAt) return;
    const update = () => setSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  if (!startedAt) {
    return (
      <button
        type="button"
        onClick={() => {
          const now = Date.now();
          window.localStorage.setItem(STORAGE_KEY, String(now));
          setStartedAt(now);
        }}
        className="flex items-center gap-2 rounded-full bg-success px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
      >
        <Play className="size-4" />
        بدء العمل
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1">
      <span className="size-2 animate-pulse rounded-full bg-success" />
      <span className="font-mono text-sm font-semibold tabular-nums" dir="ltr">{formatHMS(seconds)}</span>
      <button
        type="button"
        title="إنهاء العمل"
        onClick={() => {
          window.localStorage.removeItem(STORAGE_KEY);
          setStartedAt(null);
          setSeconds(0);
        }}
        className="grid size-8 place-items-center rounded-full bg-destructive/10 text-destructive transition hover:bg-destructive/20"
      >
        <Square className="size-4" />
      </button>
    </div>
  );
}
