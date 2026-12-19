import { connection } from "next/server";
import { storeError } from "@/lib/api-errors";
import { isAdmin, unauthorized } from "@/lib/auth";
import { getStore } from "@/lib/store";

/** GET /api/dahoe-runs — 다회 일정 갱신 기록 (관리자, 최근 순) */
export async function GET() {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  try {
    return Response.json(await getStore().listDahoeRuns());
  } catch (e) {
    return storeError(e);
  }
}

/** POST /api/dahoe-runs — 「지금 갱신」: 맥의 갱신 프로그램이 10분 안에 집어 감 */
export async function POST() {
  if (!(await isAdmin())) return unauthorized();
  try {
    return Response.json(await getStore().requestDahoeRun(), { status: 201 });
  } catch (e) {
    return storeError(e);
  }
}
