import { json } from "@/lib/api";
import { ADMIN_COOKIE } from "@/lib/admin-auth";
import { cookies } from "next/headers";

export async function POST() {
  (await cookies()).delete(ADMIN_COOKIE);
  return json({ ok: true });
}
