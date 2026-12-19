"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RECRUIT, won } from "@/data/recruit";

// 한국 시간 기준 마감일까지 남은 날 (마감 시각 미확정이라 날짜 단위로만 계산)
function daysLeft(): number | null {
  const todayKst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const diff = (Date.parse(RECRUIT.deadlineDate) - Date.parse(todayKst)) / 86400000;
  return Math.round(diff);
}

export function RecruitBanner() {
  const [left, setLeft] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 오늘 날짜는 브라우저에서만 계산 (서버 렌더와 어긋나지 않게)
  useEffect(() => setLeft(daysLeft()), []);

  const closed = left !== null && left < 0;

  return (
    <section id="recruit" aria-labelledby="recruit-title" className="container-m scroll-mt-24 py-10">
      <div className="rounded-3xl bg-brand p-6 text-white shadow-lg">
        <p className="text-[0.95rem] font-bold text-white/85">{RECRUIT.year} 멤버십</p>
        <h2 id="recruit-title" className="mt-1 text-[1.5rem] font-black leading-snug">
          {closed ? "모집이 마감되었어요" : "지금 함께할 멤버를 모집해요"}
        </h2>

        {!closed && (
          <p className="mt-3 inline-flex items-center rounded-full bg-white px-4 py-1.5 text-[1.05rem] font-black text-brand">
            {left === null ? "12월 28일 마감" : left === 0 ? "오늘 마감" : `마감까지 ${left}일`}
          </p>
        )}

        <dl className="mt-5 grid gap-2 text-[1rem]">
          {RECRUIT.schedule.map((s) => (
            <div key={s.title} className="flex justify-between gap-3 border-b border-white/20 pb-2">
              <dt className="font-bold">{s.title}</dt>
              <dd className="font-bold">{s.date}</dd>
            </div>
          ))}
          {RECRUIT.fees.map((f) => (
            <div key={f.label} className="flex justify-between gap-3 border-b border-white/20 pb-2 last:border-0">
              <dt>연 회비 · {f.label}</dt>
              <dd className="font-bold">{won(f.amount)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[0.95rem] text-white/90">회비는 선정 안내를 받은 뒤에 입금해 주세요.</p>

        {!closed && (
          <Link href="/apply" className="btn mt-5 min-h-[58px] bg-white text-[1.1rem] text-brand hover:bg-brand-soft">
            {RECRUIT.year} 멤버십 신청하기
          </Link>
        )}
      </div>
    </section>
  );
}
