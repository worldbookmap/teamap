import fs from "node:fs/promises";
import path from "node:path";
import type { DahoeAccount, DahoeAccountInput, DahoeRun, Gathering, GatheringInput, RegionMap, RegionMapInput, Tasting, TastingInput, Tea, TeaInput } from "../types";
import { DAHOE_ACCOUNTS } from "@/data/dahoe";
import { buildSeedTeas } from "./seed";
import type { TeaStore } from "./types";

/** Supabase 를 설정하기 전 로컬 테스트용 저장소: .data/teas.json + .data/uploads/ */
export const DATA_DIR = path.join(process.cwd(), ".data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "teas.json");
const TASTING_FILE = path.join(DATA_DIR, "tastings.json");
const MAP_FILE = path.join(DATA_DIR, "region-maps.json");
const GATHERING_FILE = path.join(DATA_DIR, "gatherings.json");
const DAHOE_ACCOUNT_FILE = path.join(DATA_DIR, "dahoe-accounts.json");
/** scripts/dahoe-runner.mts 도 같은 파일을 씀 */
export const DAHOE_RUN_FILE = path.join(DATA_DIR, "dahoe-runs.json");

let queue: Promise<unknown> = Promise.resolve();
/** 파일 쓰기가 겹치지 않도록 순서대로 실행 */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.catch(() => {});
  return next;
}

async function readAll(): Promise<Tea[]> {
  try {
    const teas: Tea[] = JSON.parse(await fs.readFile(DB_FILE, "utf8"));
    return teas.map((t) => ({ ...t, parent_id: t.parent_id ?? null, maker: t.maker ?? "", thetea_slug: t.thetea_slug ?? null, figures: t.figures ?? [] }));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    const now = new Date().toISOString();
    const seeded = (await buildSeedTeas()).map((t) => ({
      ...t,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    }));
    await writeAll(seeded);
    return seeded;
  }
}

async function writeAll(teas: Tea[]) {
  await writeJson(DB_FILE, teas);
}

async function writeJson(file: string, data: unknown) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);
}

async function readList<T>(file: string): Promise<T[]> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}
const readTastings = () => readList<Tasting>(TASTING_FILE);
const readMaps = () => readList<RegionMap>(MAP_FILE);
const readGatherings = () => readList<Gathering>(GATHERING_FILE);
/** 파일이 없으면 처음 계정들로 시작 */
async function readDahoeAccounts(): Promise<DahoeAccount[]> {
  try {
    return JSON.parse(await fs.readFile(DAHOE_ACCOUNT_FILE, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return DAHOE_ACCOUNTS.map((a) => ({ ...a }));
  }
}

async function readDahoeRuns(): Promise<DahoeRun[]> {
  try {
    return JSON.parse(await fs.readFile(DAHOE_RUN_FILE, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return [];
  }
}
const byRequestedDesc = (a: DahoeRun, b: DahoeRun) => b.requested_at.localeCompare(a.requested_at);

const byHeldDesc = (a: Gathering, b: Gathering) =>
  b.held_on.localeCompare(a.held_on) || b.time.localeCompare(a.time) || b.created_at.localeCompare(a.created_at);

const byDateDesc = (a: Tasting, b: Tasting) =>
  b.tasted_on.localeCompare(a.tasted_on) || b.created_at.localeCompare(a.created_at);

export const localStore: TeaStore = {
  kind: "local",

  list: () => serial(readAll),

  get: (id) => serial(async () => (await readAll()).find((t) => t.id === id) ?? null),

  create: (input: TeaInput) =>
    serial(async () => {
      const teas = await readAll();
      const now = new Date().toISOString();
      const tea: Tea = { ...input, id: crypto.randomUUID(), created_at: now, updated_at: now };
      teas.push(tea);
      await writeAll(teas);
      return tea;
    }),

  update: (id, input) =>
    serial(async () => {
      const teas = await readAll();
      const i = teas.findIndex((t) => t.id === id);
      if (i < 0) return null;
      teas[i] = { ...teas[i], ...input, id, updated_at: new Date().toISOString() };
      await writeAll(teas);
      return teas[i];
    }),

  remove: (id) =>
    serial(async () => {
      const teas = await readAll();
      // 하위 제품도 함께 지웁니다
      const gone = new Set([id, ...teas.filter((t) => t.parent_id === id).map((t) => t.id)]);
      const next = teas.filter((t) => !gone.has(t.id));
      if (next.length === teas.length) return false;
      await writeAll(next);
      const tastings = await readTastings();
      const kept = tastings.filter((t) => !gone.has(t.tea_id));
      if (kept.length !== tastings.length) await writeJson(TASTING_FILE, kept);
      return true;
    }),

  listTastings: (teaId) =>
    serial(async () =>
      (await readTastings()).filter((t) => !teaId || t.tea_id === teaId).sort(byDateDesc),
    ),

  createTasting: (input: TastingInput) =>
    serial(async () => {
      const list = await readTastings();
      const now = new Date().toISOString();
      const tasting: Tasting = { ...input, id: crypto.randomUUID(), created_at: now, updated_at: now };
      list.push(tasting);
      await writeJson(TASTING_FILE, list);
      return tasting;
    }),

  updateTasting: (id, input) =>
    serial(async () => {
      const list = await readTastings();
      const i = list.findIndex((t) => t.id === id);
      if (i < 0) return null;
      list[i] = { ...list[i], ...input, id, updated_at: new Date().toISOString() };
      await writeJson(TASTING_FILE, list);
      return list[i];
    }),

  removeTasting: (id) =>
    serial(async () => {
      const list = await readTastings();
      const next = list.filter((t) => t.id !== id);
      if (next.length === list.length) return false;
      await writeJson(TASTING_FILE, next);
      return true;
    }),

  listRegionMaps: () => serial(async () => (await readMaps()).sort((a, b) => a.created_at.localeCompare(b.created_at))),

  createRegionMap: (input: RegionMapInput) =>
    serial(async () => {
      const list = await readMaps();
      const now = new Date().toISOString();
      const map: RegionMap = { ...input, id: crypto.randomUUID(), created_at: now, updated_at: now };
      list.push(map);
      await writeJson(MAP_FILE, list);
      return map;
    }),

  updateRegionMap: (id, input) =>
    serial(async () => {
      const list = await readMaps();
      const i = list.findIndex((m) => m.id === id);
      if (i < 0) return null;
      list[i] = { ...list[i], ...input, id, updated_at: new Date().toISOString() };
      await writeJson(MAP_FILE, list);
      return list[i];
    }),

  removeRegionMap: (id) =>
    serial(async () => {
      const list = await readMaps();
      const next = list.filter((m) => m.id !== id);
      if (next.length === list.length) return false;
      await writeJson(MAP_FILE, next);
      return true;
    }),

  listGatherings: () => serial(async () => (await readGatherings()).sort(byHeldDesc)),

  createGathering: (input: GatheringInput) =>
    serial(async () => {
      const list = await readGatherings();
      const now = new Date().toISOString();
      const g: Gathering = { ...input, id: crypto.randomUUID(), created_at: now, updated_at: now };
      list.push(g);
      await writeJson(GATHERING_FILE, list);
      return g;
    }),

  updateGathering: (id, input) =>
    serial(async () => {
      const list = await readGatherings();
      const i = list.findIndex((g) => g.id === id);
      if (i < 0) return null;
      list[i] = { ...list[i], ...input, id, updated_at: new Date().toISOString() };
      await writeJson(GATHERING_FILE, list);
      return list[i];
    }),

  removeGathering: (id) =>
    serial(async () => {
      const list = await readGatherings();
      const next = list.filter((g) => g.id !== id);
      if (next.length === list.length) return false;
      await writeJson(GATHERING_FILE, next);
      return true;
    }),

  listDahoeAccounts: () => serial(readDahoeAccounts),

  addDahoeAccount: (input: DahoeAccountInput) =>
    serial(async () => {
      const list = await readDahoeAccounts();
      const i = list.findIndex((a) => a.id === input.id);
      const a: DahoeAccount = { ...list[i], ...input, created_at: list[i]?.created_at ?? new Date().toISOString() };
      if (i < 0) list.push(a);
      else list[i] = a;
      await writeJson(DAHOE_ACCOUNT_FILE, list);
      return a;
    }),

  removeDahoeAccount: (id) =>
    serial(async () => {
      const list = await readDahoeAccounts();
      const next = list.filter((a) => a.id !== id);
      if (next.length === list.length) return false;
      await writeJson(DAHOE_ACCOUNT_FILE, next);
      return true;
    }),

  listDahoeRuns: (limit = 5) => serial(async () => (await readDahoeRuns()).sort(byRequestedDesc).slice(0, limit)),

  requestDahoeRun: () =>
    serial(async () => {
      const runs = await readDahoeRuns();
      const open = runs.sort(byRequestedDesc).find((r) => r.status === "requested" || r.status === "running");
      if (open) return open;
      const run: DahoeRun = {
        id: crypto.randomUUID(),
        trigger: "manual",
        status: "requested",
        requested_at: new Date().toISOString(),
        started_at: null,
        finished_at: null,
        message: "",
      };
      await writeJson(DAHOE_RUN_FILE, [run, ...runs]);
      return run;
    }),

  // 로컬에서는 서버(/api/upload)를 거쳐 저장
  signUpload: async () => null,

  async uploadImage(file) {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${crypto.randomUUID()}${extOf(file)}`;
    await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
    return `/api/uploads/${name}`;
  },
};

export function extOf(file: { name: string; type: string }) {
  const fromName = path.extname(file.name).toLowerCase();
  if (/^\.(jpe?g|png|webp|gif|avif)$/.test(fromName)) return fromName;
  return { "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif" }[file.type] ?? ".jpg";
}
