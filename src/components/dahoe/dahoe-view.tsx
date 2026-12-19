"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CalendarClock, Clock, MapPin, Plane, Repeat, Settings2, Wallet } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DahoeAccountsDialog } from "@/components/dahoe/dahoe-accounts-dialog";
import { DahoeRunStatus } from "@/components/dahoe/dahoe-run-status";
import { Button } from "@/components/ui/button";
import { dateParts } from "@/components/gathering/gathering-utils";
import {
  DAHOE_ACCOUNTS,
  DAHOE_CHECKED_AT,
  DAHOE_EVENTS,
  DAHOE_REGULARS,
  DAHOE_TRIPS,
  type DahoeEvent,
} from "@/data/dahoe";
import { api } from "@/lib/api";
import type { DahoeAccount } from "@/lib/types";
import { cn } from "@/lib/utils";

const insta = (id: string) => `https://www.instagram.com/${id}/`;
type NameOf = (id: string) => string;

/** 오늘 (YYYY-MM-DD, 이 기기 시간대). 서버 렌더에서는 마지막 확인일 */
const noSubscribe = () => () => {};
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** 두 날짜 사이 일 수 */
const daysBetween = (a: string, b: string) =>
  Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 86_400_000);
const ymd = (s: string): [number, number, number] => {
  const [y, m, d] = s.split("-").map(Number);
  return [y, m - 1, d];
};

/** 다가오는 다회의 기준 날짜: 오늘 이후 첫 회차 (날짜 미정이면 마감일) */
function nextDate(e: DahoeEvent, today: string): string | null {
  const next = e.dates.find((d) => d >= today);
  if (next) return next;
  if (!e.dates.length && e.until && e.until >= today) return e.until;
  return null;
}
const lastDate = (e: DahoeEvent) => e.dates.at(-1) ?? e.until ?? "";

/** 같은 날 다회의 순서: "오전"·"오후"처럼 시각 없이 적은 것도 그 무렵으로 */
const timeKey = (t?: string) => (!t ? "" : t.startsWith("오전") ? "09:00" : t.startsWith("오후") ? "13:00" : t);

function dday(date: string, today: string) {
  const n = daysBetween(today, date);
  return n === 0 ? "오늘" : n === 1 ? "내일" : `D-${n}`;
}

/** 12/24 (목) */
const shortDate = (d: string) => {
  const p = dateParts(d);
  return `${p.m}/${p.d} (${p.wd})`;
};

/** 「다회 일정」 탭: 차 계정 인스타그램에서 모은 다회 공지 */
export function DahoeView({ admin }: { admin: boolean }) {
  // 계정 목록은 저장소에서 (받기 전에는 처음 계정들)
  const [accounts, setAccounts] = useState<DahoeAccount[]>(DAHOE_ACCOUNTS);
  const [managing, setManaging] = useState(false);
  useEffect(() => {
    api.listDahoeAccounts().then(setAccounts).catch(() => {});
  }, []);
  // 목록에서 뺀 계정의 지난 공지도 이름은 보이게
  const accountName: NameOf = (id) =>
    accounts.find((a) => a.id === id)?.name ?? DAHOE_ACCOUNTS.find((a) => a.id === id)?.name ?? `@${id}`;
  const today = useSyncExternalStore(noSubscribe, localToday, () => DAHOE_CHECKED_AT);
  const [account, setAccount] = useState<string>("all");

  const { upcoming, past } = useMemo(() => {
    const mine = DAHOE_EVENTS.filter((e) => account === "all" || e.account === account);
    const upcoming = mine
      .map((e) => ({ e, next: nextDate(e, today) }))
      .filter((x): x is { e: DahoeEvent; next: string } => !!x.next)
      .sort((a, b) => a.next.localeCompare(b.next) || timeKey(a.e.time).localeCompare(timeKey(b.e.time)));
    const past = mine
      .filter((e) => !nextDate(e, today))
      .sort((a, b) => lastDate(b).localeCompare(lastDate(a)));
    return { upcoming, past };
  }, [account, today]);

  // 다가오는 다회를 달별로
  const months = useMemo(() => {
    const groups = new Map<string, typeof upcoming>();
    for (const x of upcoming) {
      const key = x.next.slice(0, 7);
      groups.set(key, [...(groups.get(key) ?? []), x]);
    }
    return [...groups.entries()];
  }, [upcoming]);

  const regulars = DAHOE_REGULARS.filter((r) => account === "all" || r.account === account);
  const trips = DAHOE_TRIPS.filter((t) => t.to >= today && (account === "all" || t.account === account));
  const checked = dateParts(DAHOE_CHECKED_AT);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-12 sm:px-6 lg:pt-10">
      {/* 머리말 */}
      <header className="flex flex-col gap-6 border-b pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-3">
          <p className="text-xs tracking-[0.25em] text-muted-foreground">
            TEA GATHERINGS <span className="font-zh tracking-[0.4em]">茶會日程</span>
          </p>
          <h2 className="font-heading text-3xl font-normal tracking-tight sm:text-4xl">다회 일정</h2>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            찻집과 팽주들의 인스타그램에 올라온 다회 공지를 모았어요. 신청은 각 공지에 적힌 방법으로 직접 해 주세요.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border bg-border text-center md:min-w-[340px]">
          {[
            ["다가오는 다회", upcoming.length, "개"],
            ["살펴보는 계정", accounts.length, "곳"],
            ["마지막 확인", `${checked.m}.${checked.d}`, ""],
          ].map(([label, n, unit]) => (
            <div key={label} className="bg-card px-2 py-3">
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className="font-heading text-2xl font-normal tabular-nums">
                {n}
                {unit && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {admin && <DahoeRunStatus />}

      {/* 계정 고르기 */}
      <div className="sticky top-0 z-10 -mx-4 flex items-center gap-2 bg-background px-4 py-3 sm:-mx-6 sm:px-6">
        <div role="tablist" aria-label="계정" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {[{ id: "all", name: "전체" }, ...accounts].map((a) => (
            <button
              key={a.id}
              role="tab"
              aria-selected={account === a.id}
              onClick={() => setAccount(a.id)}
              className={cn(
                "relative shrink-0 rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                account === a.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {account === a.id && (
                <motion.span
                  layoutId="dahoe-filter"
                  className="absolute inset-0 rounded-md bg-secondary"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                />
              )}
              <span className="relative">{a.name}</span>
            </button>
          ))}
        </div>
        {admin && (
          <Button variant="outline" size="sm" className="shrink-0 max-sm:px-2" onClick={() => setManaging(true)} aria-label="다회 계정 관리">
            <Settings2 /> <span className="max-sm:hidden">계정 관리</span>
          </Button>
        )}
      </div>

      {admin && (
        <DahoeAccountsDialog
          open={managing}
          onOpenChange={setManaging}
          accounts={accounts}
          onChange={(next) => {
            setAccounts(next);
            if (account !== "all" && !next.some((a) => a.id === account)) setAccount("all");
          }}
        />
      )}

      {account !== "all" && <AccountNote a={accounts.find((a) => a.id === account)} />}

      {/* 다가오는 다회 */}
      {!months.length ? (
        <p className="mt-6 rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          지금 올라온 다회 공지가 없어요.
        </p>
      ) : (
        <div className="mt-6 space-y-10">
          {months.map(([month, list]) => (
            <section key={month} className="space-y-4">
              <h3 className="flex items-baseline gap-3">
                <span className="font-heading text-2xl font-normal tabular-nums">{Number(month.slice(5))}월</span>
                <span className="text-sm text-muted-foreground tabular-nums">{month.slice(0, 4)}</span>
                <span className="h-px flex-1 self-center bg-border" />
                <span className="text-xs text-muted-foreground">{list.length}개</span>
              </h3>
              <motion.ul layout className="grid gap-4 md:grid-cols-2">
                <AnimatePresence initial={false} mode="popLayout">
                  {list.map(({ e, next }) => (
                    <EventCard key={e.id} e={e} next={next} today={today} accountName={accountName} />
                  ))}
                </AnimatePresence>
              </motion.ul>
            </section>
          ))}
        </div>
      )}

      {/* 정기 모임 · 차산지 여행 */}
      {(regulars.length > 0 || trips.length > 0) && (
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {regulars.length > 0 && (
            <section className="rounded-lg bg-secondary p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-heading text-xl font-normal">
                <Repeat className="size-4 text-muted-foreground" /> 정기 모임
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">매번 따로 공지가 올라와요.</p>
              <ul className="mt-4 space-y-3 text-sm">
                {regulars.map((r) => (
                  <li key={r.title} className="space-y-0.5">
                    <p>
                      <b className="font-medium">{r.title}</b>{" "}
                      <a href={insta(r.account)} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                        · {accountName(r.account)}
                      </a>
                    </p>
                    <p className="text-muted-foreground">
                      {r.when} · {r.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {trips.length > 0 && (
            <section className="rounded-lg bg-secondary p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-heading text-xl font-normal">
                <Plane className="size-4 text-muted-foreground" /> 차산지 여행
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                {trips.map((t) => (
                  <li key={t.source} className="space-y-0.5">
                    <a href={t.source} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1 font-medium">
                      {t.title}
                      <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-foreground" />
                    </a>
                    <p className="text-muted-foreground">
                      {t.from.replaceAll("-", ".")} – {shortDate(t.to)} · {t.fee} · {accountName(t.account)}
                      {t.note && ` · ${t.note}`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* 지난 다회 */}
      {past.length > 0 && (
        <section className="mt-12">
          <h3 className="flex items-baseline gap-3">
            <span className="font-heading text-xl font-normal">지난 다회</span>
            <span className="h-px flex-1 self-center bg-border" />
          </h3>
          <ul className="mt-3 divide-y text-sm">
            {past.map((e) => (
              <li key={e.id}>
                <a
                  href={e.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-baseline gap-3 py-2.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span className="w-28 shrink-0 tabular-nums">
                    {e.dates.length ? e.dates.map((d) => shortDate(d).split(" ")[0]).join(", ") : "—"}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {e.title} <span className="text-xs">· {accountName(e.account)}</span>
                  </span>
                  <ArrowUpRight className="size-3.5 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 살펴보는 계정 */}
      <footer className="mt-14 flex flex-col items-center gap-3 text-center text-sm text-muted-foreground">
        <span className="font-zh text-xs tracking-[0.5em]">一期一會</span>
        <p>이 계정들의 공지를 며칠에 한 번씩 모아요.</p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {accounts.map((a) => (
            <a
              key={a.id}
              href={insta(a.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border bg-background px-3 py-1 text-xs transition-colors hover:text-foreground"
            >
              @{a.id}
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}

function AccountNote({ a }: { a?: DahoeAccount }) {
  if (!a) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <a href={insta(a.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-foreground">
        @{a.id} <ArrowUpRight className="size-3.5" />
      </a>
      {a.note && <span>{a.note}</span>}
    </p>
  );
}

const STATUS: Record<NonNullable<DahoeEvent["status"]>, { label: string; className: string } | null> = {
  open: null,
  closed: { label: "마감", className: "bg-muted text-muted-foreground" },
  waitlist: { label: "마감 · 대기 신청", className: "bg-muted text-muted-foreground" },
};

function EventCard({ e, next, today, accountName }: { e: DahoeEvent; next: string; today: string; accountName: NameOf }) {
  const undated = !e.dates.length;
  const p = dateParts(next);
  const status = e.status ? STATUS[e.status] : null;
  const others = e.dates.filter((d) => d !== next && d >= today);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn("flex gap-4 rounded-lg border bg-card p-4 sm:p-5", status && "opacity-75")}
    >
      {/* 달력 한 장 같은 날짜 */}
      <div className="flex w-14 shrink-0 flex-col items-center self-start overflow-hidden rounded-lg bg-background ring-1 ring-border">
        <span className="w-full bg-primary py-0.5 text-center text-[10px] font-medium tracking-wider text-white">{p.m}월</span>
        <span className="font-heading text-2xl leading-8 font-normal tabular-nums">{undated ? "中" : p.d}</span>
        <span className="pb-1 text-[10px] text-muted-foreground">{undated ? "수시" : p.wd}</span>
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <a
            href={insta(e.account)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-muted-foreground hover:text-foreground"
          >
            {accountName(e.account)}
            {e.with && <span className="font-normal"> × @{e.with}</span>}
          </a>
          {!undated && (
            <span className="rounded-full bg-secondary px-2 py-0.5 font-medium tabular-nums">{dday(next, today)}</span>
          )}
          {status && <span className={cn("rounded-full px-2 py-0.5 font-medium", status.className)}>{status.label}</span>}
        </div>

        <h4 className="font-heading text-lg leading-snug font-normal">{e.title}</h4>
        {e.detail && <p className="text-sm leading-6 text-muted-foreground">{e.detail}</p>}

        <dl className="space-y-1 text-sm">
          {(e.time || e.dateNote || others.length > 0) && (
            <div className="flex gap-2">
              <dt className="sr-only">시간</dt>
              <Clock className="mt-[0.2rem] size-3.5 shrink-0 text-muted-foreground" />
              <dd>
                {[
                  e.time,
                  e.dateNote,
                  others.length > 0 && `${others.map((d) => shortDate(d)).join(", ")}에도`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="sr-only">장소</dt>
            <MapPin className="mt-[0.2rem] size-3.5 shrink-0 text-muted-foreground" />
            <dd>
              {e.place}
              {e.address && <span className="text-muted-foreground"> · {e.address}</span>}
            </dd>
          </div>
          {(e.fee || e.apply) && (
            <div className="flex gap-2">
              <dt className="sr-only">회비와 신청</dt>
              <Wallet className="mt-[0.2rem] size-3.5 shrink-0 text-muted-foreground" />
              <dd>{[e.fee, e.apply && `신청 ${e.apply}`].filter(Boolean).join(" · ")}</dd>
            </div>
          )}
        </dl>

        <a
          href={e.source}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 pt-1 text-sm font-medium text-primary hover:underline"
        >
          <CalendarClock className="size-3.5" /> 인스타그램 공지 보기
        </a>
      </div>
    </motion.li>
  );
}
