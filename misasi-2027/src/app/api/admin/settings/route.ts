import { errorMessage, json, requireAdmin } from "@/lib/api";
import { sanitizeSettings } from "@/lib/settings";
import { getStore } from "@/lib/store";

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const store = getStore();
    const next = sanitizeSettings(await req.json().catch(() => ({})), await store.getSettings());
    await store.saveSettings(next);
    return json({ settings: next });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}
