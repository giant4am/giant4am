"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SUBMITTED_STORAGE_KEY } from "@/lib/application";
import { PENDING_TEXT, type SiteSettings } from "@/lib/settings";
import { loadJSON } from "@/lib/storage";
import type { Submitted } from "../ApplyFlow";

export function CompleteView() {
  const params = useSearchParams();
  const [sub, setSub] = useState<Submitted | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장값 복원
    setSub(loadJSON<Submitted>(SUBMITTED_STORAGE_KEY));
    fetch("/api/settings").then((r) => r.json()).then((j) => j.settings && setSettings(j.settings)).catch(() => undefined);
  }, []);

  const receiptNo = params.get("no") ?? sub?.receiptNo ?? "";

  const steps = [
    { icon: "📥", title: "접수", desc: "지금 완료됐어요." },
    { icon: "🔍", title: "운영진 확인", desc: settings?.afterSubmitGuide || "운영진이 신청서를 확인하고 연락드려요." },
    { icon: "💳", title: "회비 안내", desc: settings?.paymentMethod ? `${settings.paymentMethod}${settings.membershipFee ? ` · ${settings.membershipFee}` : ""}` : PENDING_TEXT },
    { icon: "🎉", title: "등록 완료", desc: "소속 연구소 안내와 함께 2027년 활동이 시작돼요." },
  ];

  return (
    <div className="container-m py-10">
      <div className="text-center">
        <span aria-hidden className="text-5xl">💜</span>
        <h1 className="h1 mt-3">{sub?.nickname ? `${sub.nickname}님, ` : ""}신청이 접수됐어요!</h1>
        <p className="lead mt-2">미사시와 함께해 주셔서 고마워요.</p>
      </div>

      <div className="mt-8 rounded-3xl border-2 border-brand bg-brand-soft p-6 text-center">
        <p className="text-[0.9rem] font-bold text-brand-mid">나의 접수번호</p>
        <p className="mt-1 text-[1.8rem] font-black tracking-wider text-brand">{receiptNo || "-"}</p>
        <p className="mt-2 text-[0.88rem] text-ink-soft">문의하실 때 이 번호를 알려주세요. 화면을 캡처해 두시면 편해요.</p>
      </div>

      {sub?.isTest && (
        <p className="mt-4 rounded-2xl bg-[#fff7e6] p-3 text-center text-[0.9rem] text-[#7a4b00]">
          🛠️ 테스트 기간에 접수된 신청서예요.
        </p>
      )}

      <section className="mt-8" aria-labelledby="next-title">
        <h2 id="next-title" className="h2">앞으로 이렇게 진행돼요</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {steps.map((s, i) => (
            <li key={s.title} className={`card flex gap-4 ${i === 0 ? "border-2 border-brand" : ""}`}>
              <span aria-hidden className="text-2xl">{s.icon}</span>
              <div>
                <p className="font-bold">{i + 1}. {s.title}</p>
                <p className="text-[0.95rem] text-ink-soft">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {settings?.contact && (
        <p className="mt-6 text-center text-[0.95rem]">문의: <strong>{settings.contact}</strong></p>
      )}

      <div className="mt-8 flex flex-col gap-3">
        <Link href="/labs" className="btn-primary">5대 연구소 더 알아보기</Link>
        <Link href="/" className="btn-ghost">홈으로</Link>
      </div>
    </div>
  );
}
