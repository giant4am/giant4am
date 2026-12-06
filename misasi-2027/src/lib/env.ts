// 서버 전용 환경변수 읽기. (NEXT_PUBLIC_ 이 없는 값은 브라우저로 절대 전달되지 않음)
import "server-only";

export function isLiveMode(): boolean {
  return process.env.LIVE_MODE === "true";
}

export function supabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function storageKind(): "supabase" | "local-file" {
  return supabaseConfig() ? "supabase" : "local-file";
}
