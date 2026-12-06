import { errorMessage, json, requireAdmin } from "@/lib/api";
import { STATUS_ORDER, type ApplicationStatus } from "@/lib/application";
import { getStore } from "@/lib/store";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/applications/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    return json({ history: await getStore().listHistory(id) });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/applications/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { status?: unknown; adminMemo?: unknown };
  const patch: { status?: ApplicationStatus; adminMemo?: string } = {};
  if (typeof body.status === "string") {
    if (!STATUS_ORDER.includes(body.status as ApplicationStatus)) return json({ error: "알 수 없는 상태예요." }, 400);
    patch.status = body.status as ApplicationStatus;
  }
  if (typeof body.adminMemo === "string") patch.adminMemo = body.adminMemo.slice(0, 2000);
  try {
    const rec = await getStore().updateApplication(id, patch);
    if (!rec) return json({ error: "신청서를 찾지 못했어요." }, 404);
    return json({ application: rec });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}
