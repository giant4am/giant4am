import "server-only";
import { NextResponse } from "next/server";
import { isAdmin } from "./admin-auth";
import { StorageError } from "./store";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function errorMessage(e: unknown): string {
  if (e instanceof StorageError) return e.message;
  console.error(e);
  return "잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.";
}

/** 운영진 로그인 확인. 실패 시 401 응답을 반환 */
export async function requireAdmin(): Promise<NextResponse | null> {
  if (!(await isAdmin())) return json({ error: "운영진 로그인이 필요해요." }, 401);
  return null;
}

// 아주 단순한 메모리 기반 요청 제한 (서버 인스턴스 단위)
const buckets = new Map<string, number[]>();
export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) buckets.clear();
  return arr.length > max;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
