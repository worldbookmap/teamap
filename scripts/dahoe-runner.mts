// 다회 일정 자동 갱신: 맥의 launchd 가 10분마다 부릅니다 (scripts/dahoe-launchd.sh install).
// 다음 중 하나면 `claude -p /dahoe --chrome` 을 돌립니다.
//   - 관리자가 웹에서 「지금 갱신」을 눌러 남긴 요청 (dahoe_runs 의 requested 행)
//   - 자동 일정: 월·수·금 (한국 시간) 오전 9시 이후이고, 그날 자동 갱신을 아직 안 했을 때
//     (맥이 잠들어 있었으면 깨어난 뒤 첫 확인 때)
// 사용법:
//   npm run dahoe:run            위 조건을 보고 필요하면 실행
//   npm run dahoe:run -- --dry   실행하지 않고 판단만 출력
//   npm run dahoe:run -- --now   조건과 상관없이 바로 실행 (수동 요청으로 남김)
// .env.local 에 SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY 가 있으면 Supabase, 없으면 .data/dahoe-runs.json
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { DAHOE_SCHEDULE_DAYS, DAHOE_SCHEDULE_HOUR } from "@/lib/dahoe";
import type { DahoeRun } from "@/lib/types";

const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry");
const NOW = args.has("--now");
const ROOT = process.cwd();
const RUN_FILE = path.join(ROOT, ".data", "dahoe-runs.json");
const LOG_DIR = path.join(ROOT, ".cache", "dahoe");
const LOCK = path.join(LOG_DIR, "running.lock");
const MIGRATION = "supabase/migrations/20261219000000_dahoe_runs.sql";
/** 한 번 갱신에 넉넉히 주는 시간. 넘으면 멈추고 실패로 남김 */
const TIMEOUT_MS = 90 * 60_000;
const CLAUDE = process.env.CLAUDE_BIN || "claude";

const log = (...m: unknown[]) => console.log(`[${new Date().toISOString()}]`, ...m);

// ── 저장소 (Supabase 또는 로컬 파일) ──────────────────────────────
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const db = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

async function readLocal(): Promise<DahoeRun[]> {
  try {
    return JSON.parse(await fs.readFile(RUN_FILE, "utf8"));
  } catch {
    return [];
  }
}
async function writeLocal(runs: DahoeRun[]) {
  await fs.mkdir(path.dirname(RUN_FILE), { recursive: true });
  await fs.writeFile(RUN_FILE, JSON.stringify(runs, null, 2));
}

async function listRuns(): Promise<DahoeRun[]> {
  if (!db) return (await readLocal()).sort((a, b) => b.requested_at.localeCompare(a.requested_at)).slice(0, 30);
  const { data, error } = await db.from("dahoe_runs").select("*").order("requested_at", { ascending: false }).limit(30);
  if (error?.code === "PGRST205") {
    log(`dahoe_runs 테이블이 없습니다. Supabase SQL Editor 에서 ${MIGRATION} 을 실행해 주세요.`);
    process.exit(1);
  }
  if (error) throw new Error(error.message);
  return data as DahoeRun[];
}

async function insertRun(trigger: DahoeRun["trigger"]): Promise<DahoeRun> {
  const run: DahoeRun = {
    id: crypto.randomUUID(),
    trigger,
    status: "requested",
    requested_at: new Date().toISOString(),
    started_at: null,
    finished_at: null,
    message: "",
  };
  if (!db) {
    await writeLocal([run, ...(await readLocal())]);
    return run;
  }
  const { data, error } = await db.from("dahoe_runs").insert(run).select().single();
  if (error) throw new Error(error.message);
  return data as DahoeRun;
}

async function updateRun(id: string, patch: Partial<DahoeRun>) {
  if (!db) {
    await writeLocal((await readLocal()).map((r) => (r.id === id ? { ...r, ...patch } : r)));
    return;
  }
  const { error } = await db.from("dahoe_runs").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

// ── 한국 시간 ─────────────────────────────────────────────────────
function kst(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), weekday: p.weekday as string };
}

// ── 판단 ──────────────────────────────────────────────────────────
const runs = await listRuns();
const now = new Date();
const today = kst(now);

// 도는 중으로 남았는데 너무 오래된 것은 실패로 정리 (맥이 꺼졌거나 프로그램이 죽은 경우)
for (const r of runs.filter((r) => r.status === "running")) {
  const started = Date.parse(r.started_at ?? r.requested_at);
  if (now.getTime() - started > TIMEOUT_MS + 10 * 60_000) {
    log(`오래된 실행을 정리: ${r.id}`);
    if (!DRY) await updateRun(r.id, { status: "failed", finished_at: now.toISOString(), message: "끝나지 않고 멈췄어요. 다시 눌러 주세요." });
    r.status = "failed";
  }
}

const lockAlive = await fs
  .readFile(LOCK, "utf8")
  .then((pid) => {
    try {
      process.kill(Number(pid), 0);
      return true;
    } catch {
      return false;
    }
  })
  .catch(() => false);
if (lockAlive || runs.some((r) => r.status === "running")) {
  log("이미 갱신이 돌고 있어요.");
  process.exit(0);
}

const requested = runs.filter((r) => r.status === "requested").sort((a, b) => a.requested_at.localeCompare(b.requested_at))[0];
const scheduleDay = (DAHOE_SCHEDULE_DAYS as readonly string[]).includes(today.weekday) && today.hour >= DAHOE_SCHEDULE_HOUR;
const scheduledToday = runs.some((r) => r.trigger === "schedule" && kst(new Date(r.requested_at)).date === today.date);

let reason: string | null = null;
if (NOW) reason = "바로 실행 (--now)";
else if (requested) reason = `웹에서 요청 (${requested.requested_at})`;
else if (scheduleDay && !scheduledToday) reason = `자동 일정 (${today.date} ${today.weekday})`;

if (!reason) {
  log(`할 일 없음 (오늘 ${today.date} ${today.weekday} ${today.hour}시, 자동 갱신 ${scheduledToday ? "함" : scheduleDay ? "아직" : "날 아님"})`);
  process.exit(0);
}
log(`갱신할 차례: ${reason}`);
if (DRY) process.exit(0);

// 이 갱신을 기록에 남김 (요청이 있으면 그것을, 없으면 새로)
const run = requested && !NOW ? requested : await insertRun(NOW ? "manual" : "schedule");
await fs.mkdir(LOG_DIR, { recursive: true });
await fs.writeFile(LOCK, String(process.pid));
await updateRun(run.id, { status: "running", started_at: new Date().toISOString() });

async function finish(status: "done" | "failed", message: string) {
  log(`${status}: ${message}`);
  await updateRun(run.id, { status, finished_at: new Date().toISOString(), message: message.slice(0, 1500) });
  await fs.rm(LOCK, { force: true });
}

// ── 저장소 준비: 커밋 안 한 변경이 있으면 건너뜀 (갱신이 main 에 바로 푸시하므로) ──
const git = (...a: string[]) => spawnSync("git", a, { cwd: ROOT, encoding: "utf8" });
const dirty = git("status", "--porcelain").stdout.trim();
if (dirty) {
  await finish("failed", `맥의 저장소에 커밋하지 않은 변경이 있어 건너뛰었어요:\n${dirty.split("\n").slice(0, 5).join("\n")}`);
  process.exit(0);
}
const branch = git("rev-parse", "--abbrev-ref", "HEAD").stdout.trim();
if (branch !== "main") {
  await finish("failed", `맥의 저장소가 main 이 아닌 ${branch} 브랜치에 있어 건너뛰었어요.`);
  process.exit(0);
}
const pull = git("pull", "--ff-only", "--quiet");
if (pull.status !== 0) {
  await finish("failed", `git pull 에 실패했어요: ${(pull.stderr || pull.stdout).trim().slice(0, 300)}`);
  process.exit(0);
}

// ── /dahoe 실행 ───────────────────────────────────────────────────
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const logFile = path.join(LOG_DIR, `${stamp}.log`);
const prompt =
  "/dahoe\n\n(자동 갱신으로 실행 중이라 대답해 줄 사람이 없어요. 인스타그램 로그인이 필요하거나 막히면 멈추고, 마지막 답에 그 이유를 한 줄로 적어 주세요.)";
log(`claude 실행, 기록: ${logFile}`);

const out = await new Promise<{ code: number | null; stdout: string; stderr: string; timedOut: boolean }>((resolve) => {
  const child = spawn(CLAUDE, ["-p", prompt, "--chrome", "--permission-mode", "auto", "--output-format", "json"], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  let timedOut = false;
  child.stdout.on("data", (b) => (stdout += b));
  child.stderr.on("data", (b) => (stderr += b));
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill("SIGTERM");
  }, TIMEOUT_MS);
  child.on("error", (e) => {
    clearTimeout(timer);
    resolve({ code: -1, stdout, stderr: stderr + String(e), timedOut });
  });
  child.on("close", (code) => {
    clearTimeout(timer);
    resolve({ code, stdout, stderr, timedOut });
  });
});
await fs.writeFile(logFile, `exit ${out.code}${out.timedOut ? " (timeout)" : ""}\n\n--- stdout\n${out.stdout}\n\n--- stderr\n${out.stderr}\n`);

let result = "";
let isError = out.code !== 0;
try {
  const json = JSON.parse(out.stdout);
  result = String(json.result ?? "");
  isError ||= !!json.is_error;
} catch {
  result = out.stdout.trim();
}

if (out.timedOut) await finish("failed", `${TIMEOUT_MS / 60_000}분 안에 끝나지 않아 멈췄어요.`);
else if (isError) await finish("failed", (result || out.stderr.trim() || "claude 실행에 실패했어요.").slice(-800));
else await finish("done", result || "갱신을 마쳤어요.");
