import { redirect } from "next/navigation";

// 1차 모집에서는 사용하지 않는 화면 (연구소 구상 폐기, 소속팀 없음 — 2026-12-19)
export default function Page() {
  redirect("/");
}
