"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { DAHOE_SCHEDULE_LABEL } from "@/lib/dahoe";
import type { DahoeRun } from "@/lib/types";
import { cn } from "@/lib/utils";

/** 12/19 09:12 */
const when = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** 관리자: 자동 갱신 일정, 마지막 갱신 결과, 「지금 갱신」 버튼 */
export function DahoeRunStatus() {
  const [runs, setRuns] = useState<DahoeRun[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => api.listDahoeRuns().then(setRuns).catch(() => setRuns([])), []);
  useEffect(() => {
    load();
  }, [load]);

  const latest = runs?.[0];
  const pending = latest?.status === "requested" || latest?.status === "running";
  // 기다리거나 도는 동안은 30초마다 다시 봄
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [pending, load]);

  const request = async () => {
    setBusy(true);
    try {
      const run = await api.requestDahoeRun();
      setRuns((prev) => [run, ...(prev ?? []).filter((r) => r.id !== run.id)]);
      toast.success("갱신을 요청했어요. 맥이 켜져 있으면 10분 안에 시작해요.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const line = !latest
    ? "아직 갱신 기록이 없어요."
    : latest.status === "requested"
      ? `요청함 (${when(latest.requested_at)}) · 맥이 켜져 있으면 10분 안에 시작해요`
      : latest.status === "running"
        ? `갱신 중 (${when(latest.started_at)} 시작) · 보통 10~30분 걸려요`
        : latest.status === "done"
          ? `${when(latest.finished_at)} ${latest.trigger === "schedule" ? "자동" : "수동"} 갱신 완료 · 사이트 반영까지 몇 분 걸려요`
          : `${when(latest.finished_at)} 갱신 실패`;

  return (
    <div className="mt-4 flex flex-col gap-2 rounded-lg border bg-card px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="text-muted-foreground">
          자동 갱신 <span className="text-foreground">{DAHOE_SCHEDULE_LABEL}</span>
          <span className="mx-1.5">·</span>
          <span className={cn(latest?.status === "failed" && "text-destructive")}>{runs ? line : "불러오는 중…"}</span>
        </p>
        {latest?.message && !pending && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="text-left text-xs text-muted-foreground hover:text-foreground">
            {open ? (
              <span className="whitespace-pre-wrap">{latest.message}</span>
            ) : (
              <span className="line-clamp-1">{latest.message.replace(/\s+/g, " ")}</span>
            )}
          </button>
        )}
      </div>
      <Button variant="outline" size="sm" className="shrink-0 self-start sm:self-auto" onClick={request} disabled={busy || pending}>
        {busy || pending ? <Loader2 className="animate-spin" /> : <RefreshCw />}
        {latest?.status === "running" ? "갱신 중" : latest?.status === "requested" ? "요청함" : "지금 갱신"}
      </Button>
    </div>
  );
}
