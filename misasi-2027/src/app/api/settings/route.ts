import { errorMessage, json } from "@/lib/api";
import { isLiveMode } from "@/lib/env";
import { getStore } from "@/lib/store";

export async function GET() {
  try {
    const settings = await getStore().getSettings();
    return json({ settings, live: isLiveMode() });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}
