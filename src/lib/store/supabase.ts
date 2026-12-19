import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { DahoeAccount, DahoeAccountInput, DahoeRun, Gathering, GatheringInput, RegionMap, RegionMapInput, Tasting, TastingInput, Tea, TeaInput } from "../types";
import { DAHOE_ACCOUNTS } from "@/data/dahoe";
import { extOf } from "./local";
import { MissingTableError, type TeaStore } from "./types";

export const IMAGE_BUCKET = "tea-images";
const TABLE = "teas";
const TASTINGS = "tastings";
const TASTINGS_MIGRATION = "supabase/migrations/20261028010000_tastings.sql";
const PRODUCTS_MIGRATION = "supabase/migrations/20261028020000_tea_products.sql";
const THETEA_MIGRATION = "supabase/migrations/20261109000000_thetea.sql";
const FIGURES_MIGRATION = "supabase/migrations/20261117000000_tea_figures.sql";
const MAPS = "region_maps";
const MAPS_MIGRATION = "supabase/migrations/20261028030000_region_maps.sql";
const GATHERINGS = "gatherings";
const GATHERINGS_MIGRATION = "supabase/migrations/20261109010000_gatherings.sql";
const DAHOE_ACCOUNTS_TABLE = "dahoe_accounts";
const DAHOE_ACCOUNTS_MIGRATION = "supabase/migrations/20261214000000_dahoe_accounts.sql";
const DAHOE_RUNS = "dahoe_runs";
const DAHOE_RUNS_MIGRATION = "supabase/migrations/20261219000000_dahoe_runs.sql";

let client: SupabaseClient | null = null;

/** 서버 전용 클라이언트 (service role 키 사용 — 브라우저로 내보내지 않습니다) */
function db() {
  client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  return client;
}

function check<T>({ data, error }: { data: T; error: { message: string; code?: string } | null }): T {
  if (error?.code === "PGRST205" && error.message.includes(DAHOE_RUNS)) {
    throw new MissingTableError(`${DAHOE_RUNS} 테이블`, DAHOE_RUNS_MIGRATION);
  }
  if (error?.code === "PGRST205" && error.message.includes(DAHOE_ACCOUNTS_TABLE)) {
    throw new MissingTableError(`${DAHOE_ACCOUNTS_TABLE} 테이블`, DAHOE_ACCOUNTS_MIGRATION);
  }
  if (error?.code === "PGRST205" && error.message.includes(GATHERINGS)) {
    throw new MissingTableError(`${GATHERINGS} 테이블`, GATHERINGS_MIGRATION);
  }
  if (error?.code === "PGRST205" && error.message.includes(MAPS)) {
    throw new MissingTableError(`${MAPS} 테이블`, MAPS_MIGRATION);
  }
  if (error?.code === "PGRST205" && error.message.includes(TASTINGS)) {
    throw new MissingTableError(`${TASTINGS} 테이블`, TASTINGS_MIGRATION);
  }
  // PGRST204: 컬럼 없음 (제품 기능 마이그레이션 전)
  if (error?.code === "PGRST204" && /parent_id|maker/.test(error.message)) {
    throw new MissingTableError("제품용 컬럼(parent_id, maker)", PRODUCTS_MIGRATION);
  }
  if (error?.code === "PGRST204" && /thetea_slug/.test(error.message)) {
    throw new MissingTableError("백과사전 연결용 컬럼(thetea_slug)", THETEA_MIGRATION);
  }
  if (error?.code === "PGRST204" && /figures/.test(error.message)) {
    throw new MissingTableError("설명 사진용 컬럼(figures)", FIGURES_MIGRATION);
  }
  if (error) throw new Error(error.message);
  return data;
}

/** numeric 컬럼은 문자열로 올 수 있어 숫자로 맞춥니다 */
const normTasting = (t: Tasting): Tasting => ({ ...t, rating: t.rating == null ? null : Number(t.rating) });

const normGathering = (g: Gathering): Gathering => ({ ...g, teas: Array.isArray(g.teas) ? g.teas : [], time: g.time ?? "" });

/** 마이그레이션 전 행에는 parent_id·maker·thetea_slug·figures 가 없을 수 있습니다 */
const normTea = (t: Tea): Tea => ({
  ...t,
  parent_id: t.parent_id ?? null,
  maker: t.maker ?? "",
  thetea_slug: t.thetea_slug ?? null,
  figures: Array.isArray(t.figures) ? t.figures : [],
});

/** 제품 기능 마이그레이션 전이면 기본값과 같은 필드는 빼고 보냅니다 (기존 기능은 계속 작동) */
function withoutDefaultProductFields<T extends Partial<TeaInput>>(input: T): T {
  const out = { ...input };
  if (out.parent_id == null) delete out.parent_id;
  if (!out.maker) delete out.maker;
  return out;
}

/** 백과사전·설명 사진 컬럼 마이그레이션 전이면, 기본값일 때 그 필드를 빼고 다시 시도합니다 */
async function withTheteaFallback<R extends { error: { message: string; code?: string } | null }>(
  input: Partial<TeaInput>,
  run: (input: Partial<TeaInput>) => PromiseLike<R>,
): Promise<R> {
  const res = await run(input);
  if (res.error?.code === "PGRST204" && /thetea_slug/.test(res.error.message) && input.thetea_slug == null) {
    const rest = { ...input };
    delete rest.thetea_slug;
    return withTheteaFallback(rest, run);
  }
  // 설명 사진 마이그레이션 전이어도 설명 사진이 없는 차는 그대로 저장
  if (res.error?.code === "PGRST204" && /figures/.test(res.error.message) && !input.figures?.length) {
    const rest = { ...input };
    delete rest.figures;
    return withTheteaFallback(rest, run);
  }
  return res;
}

/** 무료 플랜이 쉬는 상태로 잠기지 않도록 가벼운 조회 한 번 (하루 한 번 cron 에서 호출) */
export async function pingSupabase() {
  check(await db().from(TABLE).select("id").limit(1));
}

export const supabaseStore: TeaStore = {
  kind: "supabase",

  async list() {
    return (check(await db().from(TABLE).select("*").order("created_at")) as Tea[]).map(normTea);
  },

  async get(id) {
    const tea = check(await db().from(TABLE).select("*").eq("id", id).maybeSingle()) as Tea | null;
    return tea && normTea(tea);
  },

  async create(input: TeaInput) {
    const res = await withTheteaFallback(withoutDefaultProductFields(input), (row) =>
      db().from(TABLE).insert(row).select().single(),
    );
    return normTea(check(res) as Tea);
  },

  async update(id, input) {
    const res = await withTheteaFallback(withoutDefaultProductFields(input), (row) =>
      db()
        .from(TABLE)
        .update({ ...row, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(),
    );
    const rows = check(res) as Tea[];
    return rows[0] ? normTea(rows[0]) : null;
  },

  async remove(id) {
    const rows = check(await db().from(TABLE).delete().eq("id", id).select("id")) as { id: string }[];
    return rows.length > 0;
  },

  async listTastings(teaId) {
    let q = db().from(TASTINGS).select("*");
    if (teaId) q = q.eq("tea_id", teaId);
    const rows = check(await q.order("tasted_on", { ascending: false }).order("created_at", { ascending: false })) as Tasting[];
    return rows.map(normTasting);
  },

  async createTasting(input: TastingInput) {
    return normTasting(check(await db().from(TASTINGS).insert(input).select().single()) as Tasting);
  },

  async updateTasting(id, input) {
    const rows = check(
      await db()
        .from(TASTINGS)
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(),
    ) as Tasting[];
    return rows[0] ? normTasting(rows[0]) : null;
  },

  async removeTasting(id) {
    const rows = check(await db().from(TASTINGS).delete().eq("id", id).select("id")) as { id: string }[];
    return rows.length > 0;
  },

  async listRegionMaps() {
    return check(await db().from(MAPS).select("*").order("created_at")) as RegionMap[];
  },

  async createRegionMap(input: RegionMapInput) {
    return check(await db().from(MAPS).insert(input).select().single()) as RegionMap;
  },

  async updateRegionMap(id, input) {
    const rows = check(
      await db()
        .from(MAPS)
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(),
    ) as RegionMap[];
    return rows[0] ?? null;
  },

  async removeRegionMap(id) {
    const rows = check(await db().from(MAPS).delete().eq("id", id).select("id")) as { id: string }[];
    return rows.length > 0;
  },

  async listGatherings() {
    const rows = check(
      await db()
        .from(GATHERINGS)
        .select("*")
        .order("held_on", { ascending: false })
        .order("time", { ascending: false })
        .order("created_at", { ascending: false }),
    ) as Gathering[];
    return rows.map(normGathering);
  },

  async createGathering(input: GatheringInput) {
    return normGathering(check(await db().from(GATHERINGS).insert(input).select().single()) as Gathering);
  },

  async updateGathering(id, input) {
    const rows = check(
      await db()
        .from(GATHERINGS)
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(),
    ) as Gathering[];
    return rows[0] ? normGathering(rows[0]) : null;
  },

  async removeGathering(id) {
    const rows = check(await db().from(GATHERINGS).delete().eq("id", id).select("id")) as { id: string }[];
    return rows.length > 0;
  },

  async listDahoeAccounts() {
    const res = await db().from(DAHOE_ACCOUNTS_TABLE).select("*").order("created_at", { ascending: true });
    // 마이그레이션 전에는 처음 계정들로 보여 줌 (추가·삭제할 때 안내)
    if (res.error?.code === "PGRST205") return DAHOE_ACCOUNTS.map((a) => ({ ...a }));
    return check(res) as DahoeAccount[];
  },

  async addDahoeAccount(input: DahoeAccountInput) {
    return check(await db().from(DAHOE_ACCOUNTS_TABLE).upsert(input, { onConflict: "id" }).select().single()) as DahoeAccount;
  },

  async removeDahoeAccount(id) {
    const rows = check(await db().from(DAHOE_ACCOUNTS_TABLE).delete().eq("id", id).select("id")) as { id: string }[];
    return rows.length > 0;
  },

  async listDahoeRuns(limit = 5) {
    const res = await db().from(DAHOE_RUNS).select("*").order("requested_at", { ascending: false }).limit(limit);
    if (res.error?.code === "PGRST205") return [];
    return check(res) as DahoeRun[];
  },

  async requestDahoeRun() {
    const open = check(
      await db().from(DAHOE_RUNS).select("*").in("status", ["requested", "running"]).order("requested_at", { ascending: false }).limit(1),
    ) as DahoeRun[];
    if (open[0]) return open[0];
    return check(await db().from(DAHOE_RUNS).insert({ trigger: "manual", status: "requested" }).select().single()) as DahoeRun;
  },

  async signUpload(file) {
    const key = `${new Date().getFullYear()}/${crypto.randomUUID()}${extOf(file)}`;
    const { signedUrl } = check(await db().storage.from(IMAGE_BUCKET).createSignedUploadUrl(key)) as { signedUrl: string };
    return { uploadUrl: signedUrl, publicUrl: db().storage.from(IMAGE_BUCKET).getPublicUrl(key).data.publicUrl };
  },

  async uploadImage(file) {
    const key = `${new Date().getFullYear()}/${crypto.randomUUID()}${extOf(file)}`;
    check(
      await db()
        .storage.from(IMAGE_BUCKET)
        .upload(key, file, { contentType: file.type || "image/jpeg", upsert: false }),
    );
    return db().storage.from(IMAGE_BUCKET).getPublicUrl(key).data.publicUrl;
  },
};
