import { errorMessage, json, requireAdmin } from "@/lib/api";
import { CHALLENGE_OPTIONS, CORE_VALUE_OPTIONS, optLabel, optLabels, PROGRAM_OPTIONS, STATUS_LABEL } from "@/lib/application";
import { getStore } from "@/lib/store";

function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  // 엑셀 수식 실행 방지 (CSV injection)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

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
      "접수번호", "접수일시(한국)", "상태", "신규/기존", "회비", "이름", "닉네임", "연락처", "입금자명", "이메일", "주소",
      "챌린지", "연금·AI", "가입 이유", "공감 가치", "만들고 싶은 습관", "나에게 하는 약속", "책·제안",
      "SNS 공개 동의", "이벤트 활용 동의", "운영진 메모", "테스트 여부", "동의 버전",
    ];
    const lines = rows.map((a) =>
      [
        a.receiptNo, kst(a.createdAt), STATUS_LABEL[a.status], a.memberType === "new" ? "신규" : "기존", a.feeKrw,
        a.name, a.nickname, a.phone, a.payerName, a.email, a.address,
        optLabels(CHALLENGE_OPTIONS, a.challenges), optLabels(PROGRAM_OPTIONS, a.programs), a.motivation,
        optLabel(CORE_VALUE_OPTIONS, a.coreValue), a.habitGoal, a.pledge, a.suggestion,
        a.agreeSns ? "동의" : "", a.agreeEvent ? "동의" : "", a.adminMemo, a.isTest ? "테스트" : "", a.consentVersion,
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
