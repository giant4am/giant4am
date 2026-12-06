import { errorMessage, json, requireAdmin } from "@/lib/api";
import { PARTICIPATION_OPTIONS, ROLE_OPTIONS, STATUS_LABEL, TIME_OPTIONS } from "@/lib/application";
import { LAB_MAP, isLabId } from "@/data/labs";
import { getStore } from "@/lib/store";

function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  // 엑셀 수식 실행 방지 (CSV injection)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const label = (opts: { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label ?? v;
const lab = (v: string) => (isLabId(v) ? LAB_MAP[v].name : "");
const kst = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false });

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const url = new URL(req.url);
  const includeTest = url.searchParams.get("includeTest") === "1";
  try {
    const rows = (await getStore().listApplications()).filter((a) => includeTest || !a.isTest);
    const header = [
      "접수번호", "접수일시(한국)", "상태", "신규/기존", "이름", "닉네임", "연락처", "이메일",
      "1순위 연구소", "2순위 연구소", "진단 추천 1", "진단 추천 2", "세부 관심 분야", "자유 참여 희망 활동",
      "활동 가능 시간", "참여 방식", "역할 희망", "가입 동기", "운영진 메모", "테스트 여부", "동의 버전",
    ];
    const lines = rows.map((a) =>
      [
        a.receiptNo, kst(a.createdAt), STATUS_LABEL[a.status], a.memberType === "new" ? "신규" : "기존",
        a.name, a.nickname, a.phone, a.email, lab(a.labFirst), lab(a.labSecond),
        a.diagnosis ? lab(a.diagnosis.primary) : "", a.diagnosis ? lab(a.diagnosis.secondary) : "",
        a.interests, a.freeActivities, a.availableTimes.map((t) => label(TIME_OPTIONS, t)).join(", "),
        label(PARTICIPATION_OPTIONS, a.participation), label(ROLE_OPTIONS, a.role), a.motivation,
        a.adminMemo, a.isTest ? "테스트" : "", a.consentVersion,
      ].map(cell).join(","),
    );
    const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n"); // BOM: 엑셀 한글 깨짐 방지
    const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="misasi-2027-applicants-${date}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}
