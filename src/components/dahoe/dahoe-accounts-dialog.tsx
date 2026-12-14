"use client";

import { ArrowUpRight, Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { parseInstagramHandle } from "@/lib/dahoe";
import type { DahoeAccount } from "@/lib/types";
import { cn } from "@/lib/utils";

/** 관리자: 「다회 일정」에서 살펴볼 인스타그램 계정을 더하고 빼기 */
export function DahoeAccountsDialog({
  open,
  onOpenChange,
  accounts,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: DahoeAccount[];
  onChange: (accounts: DahoeAccount[]) => void;
}) {
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  /** 빼기를 한 번 누른 계정 (한 번 더 눌러야 뺌) */
  const [confirming, setConfirming] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const parsed = handle.trim() ? parseInstagramHandle(handle) : null;
  const exists = parsed ? accounts.some((a) => a.id === parsed) : false;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;
    setBusy(true);
    try {
      const a = await api.addDahoeAccount({ id: parsed, name: name.trim(), note: note.trim() });
      onChange(exists ? accounts.map((x) => (x.id === a.id ? a : x)) : [...accounts, a]);
      setHandle("");
      setName("");
      setNote("");
      toast.success(exists ? `@${a.id} 정보를 고쳤어요.` : `@${a.id} 을(를) 더했어요. 다음 다회 정리 때부터 공지를 모아요.`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (confirming !== id) {
      setConfirming(id);
      return;
    }
    setRemoving(id);
    try {
      await api.removeDahoeAccount(id);
      onChange(accounts.filter((a) => a.id !== id));
      toast.success(`@${id} 을(를) 뺐어요.`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setRemoving(null);
      setConfirming(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setConfirming(null);
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>다회 계정 관리</DialogTitle>
          <DialogDescription>
            여기 있는 인스타그램 계정들의 다회 공지를 며칠에 한 번씩 모아요. 새 계정은 다음 정리 때 최근 30일치부터 살펴봐요.
          </DialogDescription>
        </DialogHeader>

        {/* 더하기 */}
        <form onSubmit={add} className="space-y-3 rounded-lg bg-secondary p-4">
          <div className="space-y-1.5">
            <Label htmlFor="dahoe-handle">인스타그램 계정</Label>
            <Input
              id="dahoe-handle"
              placeholder="@계정 또는 instagram.com/계정 링크"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!handle.trim() && !parsed}
            />
            {handle.trim() && (
              <p className={cn("text-xs", parsed ? "text-muted-foreground" : "text-destructive")}>
                {!parsed
                  ? "계정 이름을 확인해 주세요. (영문·숫자·밑줄·마침표, 30자까지)"
                  : exists
                    ? `@${parsed} 은(는) 이미 있어요. 적은 이름·메모로 고쳐요.`
                    : `@${parsed} 을(를) 더해요.`}
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
            <div className="space-y-1.5">
              <Label htmlFor="dahoe-name">보여 줄 이름</Label>
              <Input id="dahoe-name" placeholder="가게·팽주 이름" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dahoe-note">메모</Label>
              <Input
                id="dahoe-note"
                placeholder="위치·주력 차 등 (선택)"
                value={note}
                maxLength={120}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={!parsed || busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Plus />} {exists ? "고치기" : "계정 더하기"}
          </Button>
        </form>

        {/* 지금 살펴보는 계정 */}
        <ul className="divide-y">
          {accounts.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                  <b className="font-medium">{a.name}</b>{" "}
                  <a
                    href={`https://www.instagram.com/${a.id}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
                  >
                    @{a.id} <ArrowUpRight className="size-3" />
                  </a>
                </p>
                {a.note && <p className="truncate text-xs text-muted-foreground">{a.note}</p>}
              </div>
              <Button
                size="sm"
                variant={confirming === a.id ? "destructive" : "ghost"}
                className={cn("shrink-0", confirming !== a.id && "text-muted-foreground")}
                onClick={() => remove(a.id)}
                disabled={removing === a.id}
                aria-label={`@${a.id} 빼기`}
              >
                {removing === a.id ? <Loader2 className="animate-spin" /> : <X />}
                {confirming === a.id ? "정말 빼기" : <span className="max-sm:hidden">빼기</span>}
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
