import { storeError } from "@/lib/api-errors";
import { isAdmin, unauthorized } from "@/lib/auth";
import { getStore } from "@/lib/store";

/** DELETE /api/dahoe-accounts/:id — 계정 빼기 */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/dahoe-accounts/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await ctx.params;
  try {
    return (await getStore().removeDahoeAccount(id))
      ? new Response(null, { status: 204 })
      : Response.json({ error: "계정을 찾을 수 없습니다." }, { status: 404 });
  } catch (e) {
    return storeError(e);
  }
}
