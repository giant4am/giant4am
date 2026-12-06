import { errorMessage, json, requireAdmin } from "@/lib/api";
import { getStore } from "@/lib/store";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return json({ applications: await getStore().listApplications() });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}
