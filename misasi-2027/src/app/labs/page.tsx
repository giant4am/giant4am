import type { Metadata } from "next";
import Link from "next/link";
import { LABS, LAB_PRINCIPLES } from "@/data/labs";

export const metadata: Metadata = {
  title: "5대 성장연구소",
  description: "건강, 경제·연금, AI, 관계, 기록·창작. 미사시 5대 성장연구소에서 나에게 맞는 성장 활동을 찾아보세요.",
};

export default function LabsPage() {
  return (
    <div className="container-m py-10">
      <p className="font-bold text-brand-mid">5대 성장연구소</p>
      <h1 className="h1 mt-1">나의 관심사에 맞는 연구소에서 시작해요</h1>
      <p className="lead mt-3">
        정식 멤버는 한 곳의 연구소에 소속되고, 다른 연구소 활동에도 자유롭게 참여할 수 있어요.
      </p>

      <nav aria-label="연구소 바로가기" className="mt-6 flex flex-wrap gap-2">
        {LABS.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-brand-soft px-4 text-[0.9rem] font-bold text-brand"
          >
            <span aria-hidden>{l.emoji}</span> {l.name}
          </a>
        ))}
      </nav>

      <ul className="mt-8 flex flex-col gap-5">
        {LABS.map((l) => (
          <li key={l.id} id={l.id} className="card scroll-mt-24">
            <div className="flex items-center gap-3">
              <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-3xl">
                {l.emoji}
              </span>
              <div>
                <h2 className="h2">{l.name}</h2>
                <p className="text-[0.95rem] text-ink-soft">{l.short}</p>
              </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="주요 주제">
              {l.keywords.map((k) => (
                <li key={k} className="rounded-full border border-brand-line px-3 py-1 text-[0.85rem] text-brand">
                  #{k}
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl bg-brand-soft p-4">
              <p className="text-[0.9rem] font-bold text-brand">이런 분께 추천해요</p>
              <p className="mt-1 text-[0.95rem]">{l.forWhom}</p>
            </div>
            <p className="mt-4 text-[0.9rem] font-bold text-ink">활동 예시</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {l.examples.map((e) => (
                <li key={e} className="flex items-start gap-2 text-[0.95rem] text-ink-soft">
                  <span aria-hidden className="text-brand">•</span> {e}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.8rem] text-ink-soft">
              ※ 세부 활동은 소속 멤버들이 함께 자율적으로 설계해요. 위 내용은 예시예요.
            </p>
          </li>
        ))}
      </ul>

      <section className="mt-10 rounded-3xl bg-brand-soft p-6" aria-labelledby="principles-title">
        <h2 id="principles-title" className="h2">연구소 운영 원칙</h2>
        <ol className="mt-4 flex flex-col gap-2">
          {LAB_PRINCIPLES.map((p, i) => (
            <li key={p} className="flex gap-3 text-[0.95rem]">
              <span className="font-black text-brand">{i + 1}</span>
              {p}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex flex-col gap-3">
        <Link href="/diagnosis" className="btn-primary">
          <span aria-hidden>🧭</span> 나에게 맞는 연구소 찾기 (3분)
        </Link>
      </div>
    </div>
  );
}
