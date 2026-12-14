import { connection } from "next/server";
import { storeError } from "@/lib/api-errors";
import { isAdmin, unauthorized } from "@/lib/auth";
import { parseDahoeAccountInput } from "@/lib/dahoe";
import { getStore } from "@/lib/store";

/** GET /api/dahoe-accounts — 「다회 일정」에서 살펴보는 인스타그램 계정 */
export async function GET() {
  await connection();
  try {
    return Response.json(await getStore().listDahoeAccounts());
  } catch (e) {
    return storeError(e);
  }
}

/** POST /api/dahoe-accounts — 계정 추가 (이미 있으면 이름·메모를 고침) */
export async function POST(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = parseDahoeAccountInput(await request.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  try {
    return Response.json(await getStore().addDahoeAccount(parsed.value), { status: 201 });
  } catch (e) {
    return storeError(e);
  }
}
