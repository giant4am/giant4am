import { json } from "@/lib/api";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";
import { isLiveMode, storageKind } from "@/lib/env";

export async function GET() {
  return json({
    configured: adminConfigured(),
    loggedIn: await isAdmin(),
    storage: storageKind(),
    live: isLiveMode(),
  });
}
