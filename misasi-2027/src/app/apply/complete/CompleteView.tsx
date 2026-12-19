"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SUBMITTED_STORAGE_KEY } from "@/lib/application";
import { type SiteSettings } from "@/lib/settings";
import { loadJSON } from "@/lib/storage";
import { AccountBox } from "@/components/AccountBox";
import { won } from "@/data/recruit";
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
    { date: "오늘", title: "신청 접수", desc: "지금 완료됐어요. 아직 입금하지 마세요." },
    { date: "12월 29일 (화)", title: "선정 안내", desc: "적어주신 휴대폰 번호로 결과를 알려드려요." },
    { date: "12월 31일 (목)까지", title: "회비 입금", desc: `선정된 분만 입금해 주세요.${sub?.feeKrw ? ` 내 회비: ${won(sub.feeKrw)}` : ""}` },
    { date: "입금 확인 후", title: "활동 안내", desc: "입금 확인 순서대로 카페 기록 코너와 전용 단톡방을 안내해 드려요." },
  ];

  return (
    <div className="container-m py-10">
      <div className="text-center">
        <span aria-hidden className="text-5xl">💜</span>
        <h1 className="h1 mt-3">{sub?.nickname ? `${sub.nickname}님, ` : ""}신청이 접수됐어요!</h1>
        <p className="lead mt-2 text-ink">미사시와 함께해 주셔서 고마워요.</p>
      </div>

      <div className="mt-8 rounded-3xl border-2 border-brand bg-brand-soft p-6 text-center">
        <p className="text-[0.95rem] font-bold text-brand">나의 접수번호</p>
        <p className="mt-1 text-[1.8rem] font-black tracking-wider text-brand">{receiptNo || "-"}</p>
        <p className="mt-2 text-[0.95rem] text-ink">문의하실 때 이 번호를 알려주세요. 화면을 캡처해 두시면 편해요.</p>
      </div>

      {sub?.isTest && (
        <p className="mt-4 rounded-2xl bg-[#fff7e6] p-3 text-center text-[0.95rem] text-[#7a4b00]">
          🛠️ 테스트 기간에 접수된 신청서예요.
        </p>
      )}

      <section className="mt-8" aria-labelledby="next-title">
        <h2 id="next-title" className="h2">앞으로 이렇게 진행돼요</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {steps.map((s, i) => (
            <li key={s.title} className={`card ${i === 0 ? "border-2 border-brand" : ""}`}>
              <p className="text-[1rem] font-black text-brand">{s.date}</p>
              <p className="mt-1 text-[1.05rem] font-bold">{s.title}</p>
              <p className="mt-1 text-ink">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <p className="mb-2 text-ink">선정 안내를 받으신 뒤 아래 계좌로 입금해 주세요.</p>
        <AccountBox />
      </section>

      {settings?.contact && (
        <p className="mt-6 text-center text-[0.95rem]">문의: <strong>{settings.contact}</strong></p>
      )}

      <div className="mt-8 flex flex-col gap-3">
        <Link href="/" className="btn-ghost">홈으로</Link>
      </div>
    </div>
  );
}
