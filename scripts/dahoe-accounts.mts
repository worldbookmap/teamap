// 「다회 일정」에서 살펴보는 인스타그램 계정 목록 (/dahoe 스킬이 씀).
// 사용법:
//   npm run dahoe:accounts                      목록 (JSON)
//   npm run dahoe:accounts -- add 계정 [이름] [메모]
//   npm run dahoe:accounts -- remove 계정
// .env.local 에 SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY 가 있으면 Supabase, 없으면 .data/dahoe-accounts.json
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { DAHOE_ACCOUNTS } from "@/data/dahoe";
import { parseDahoeAccountInput } from "@/lib/dahoe";
import type { DahoeAccount } from "@/lib/types";

const [cmd = "list", handle, name, note] = process.argv.slice(2);
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const FILE = path.join(process.cwd(), ".data", "dahoe-accounts.json");
const MIGRATION = "supabase/migrations/20261214000000_dahoe_accounts.sql";

function fail(msg: string): never {
  console.error(msg);
  process.exit(1);
}

async function readLocal(): Promise<DahoeAccount[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return DAHOE_ACCOUNTS.map((a) => ({ ...a }));
  }
}
async function writeLocal(list: DahoeAccount[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(list, null, 2));
}

const db = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
const missing = (e: { code?: string } | null) => e?.code === "PGRST205";

if (cmd === "list") {
  if (db) {
    const { data, error } = await db.from("dahoe_accounts").select("*").order("created_at", { ascending: true });
    if (missing(error)) {
      console.error(`(dahoe_accounts 테이블이 없어 처음 계정들을 보여 줍니다. ${MIGRATION} 을 실행해 주세요.)`);
      console.log(JSON.stringify(DAHOE_ACCOUNTS, null, 2));
    } else if (error) fail(error.message);
    else console.log(JSON.stringify(data, null, 2));
  } else console.log(JSON.stringify(await readLocal(), null, 2));
} else if (cmd === "add") {
  const parsed = parseDahoeAccountInput({ id: handle ?? "", name, note });
  if (!parsed.ok) fail(parsed.error);
  const input = parsed.value;
  if (db) {
    const { data, error } = await db.from("dahoe_accounts").upsert(input, { onConflict: "id" }).select().single();
    if (missing(error)) fail(`dahoe_accounts 테이블이 없습니다. Supabase SQL Editor 에서 ${MIGRATION} 을 실행해 주세요.`);
    if (error) fail(error.message);
    console.log(JSON.stringify(data, null, 2));
  } else {
    const list = await readLocal();
    const i = list.findIndex((a) => a.id === input.id);
    const a = { ...list[i], ...input, created_at: list[i]?.created_at ?? new Date().toISOString() };
    if (i < 0) list.push(a);
    else list[i] = a;
    await writeLocal(list);
    console.log(JSON.stringify(a, null, 2));
  }
} else if (cmd === "remove") {
  if (!handle) fail("뺄 계정을 적어 주세요.");
  const id = handle.replace(/^@/, "").toLowerCase();
  if (db) {
    const { data, error } = await db.from("dahoe_accounts").delete().eq("id", id).select("id");
    if (missing(error)) fail(`dahoe_accounts 테이블이 없습니다. Supabase SQL Editor 에서 ${MIGRATION} 을 실행해 주세요.`);
    if (error) fail(error.message);
    console.log(data?.length ? `@${id} 을(를) 뺐습니다.` : `@${id} 은(는) 목록에 없습니다.`);
  } else {
    const list = await readLocal();
    const next = list.filter((a) => a.id !== id);
    await writeLocal(next);
    console.log(next.length < list.length ? `@${id} 을(를) 뺐습니다.` : `@${id} 은(는) 목록에 없습니다.`);
  }
} else fail(`알 수 없는 명령: ${cmd} (list · add · remove)`);
