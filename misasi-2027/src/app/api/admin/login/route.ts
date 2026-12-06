import { clientIp, json, rateLimited } from "@/lib/api";
import { ADMIN_COOKIE, adminConfigured, checkPassword, createSessionToken } from "@/lib/admin-auth";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  if (!adminConfigured())
    return json({ error: "운영진 비밀번호(ADMIN_PASSWORD)가 아직 설정되지 않았어요. 설정 안내서를 확인해 주세요." }, 503);
  if (rateLimited(`login:${clientIp(req)}`, 8, 15 * 60 * 1000))
    return json({ error: "로그인 시도가 너무 많아요. 15분 뒤에 다시 시도해 주세요." }, 429);
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  if (typeof body.password !== "string" || !checkPassword(body.password)) {
    await new Promise((r) => setTimeout(r, 600));
    return json({ error: "비밀번호가 맞지 않아요." }, 401);
  }
  const { token, maxAge } = createSessionToken();
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
  return json({ ok: true });
}
