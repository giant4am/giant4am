import Link from "next/link";
import { RecruitBanner } from "@/components/RecruitBanner";
import {
  CHALLENGES,
  DAWN,
  MONTH,
  MONTH_NOTE,
  PENDING,
  PHILOSOPHY,
  PROMISES,
  RECRUIT,
  won,
} from "@/data/recruit";

const FAQ = [
  {
    q: "소속팀이 따로 있나요?",
    a: "소속팀은 없어요. 대신 다섯 가지 챌린지 중 1개 이상은 꼭 선택해 주세요. 여러 개를 골라도 돼요. 연금·AI 수업도 원하면 함께 선택할 수 있어요.",
  },
  {
    q: "기존 멤버와 신규 멤버는 어떻게 나뉘나요?",
    a: `2026년 유료 회원이셨다면 기존 멤버(${won(200000)}), 처음 함께하신다면 신규 멤버(${won(240000)})예요.`,
  },
  {
    q: "회비는 언제 입금하나요?",
    a: "신청만 먼저 해 주세요. 12월 29일 선정 안내를 받은 분만 12월 31일까지 입금하시면 돼요.",
  },
  {
    q: "새벽에 꼭 일어나야 하나요?",
    a: "04:30부터 줌이 열려 있지만 참여 시간은 각자 정해요. 한달기록·필사처럼 줌 모임 없이 하루 중 인증하는 챌린지도 있어요.",
  },
  { q: "환불은 어떻게 되나요?", a: PENDING },
];

export default function Home() {
  return (
    <>
      {/* 1. 미사시 소개 (첫 화면) */}
      <section className="bg-gradient-to-b from-brand-soft to-white">
        <div className="container-m flex flex-col gap-5 pt-10 pb-10">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-1.5 text-[0.9rem] font-bold text-brand shadow-sm">
            <span aria-hidden>💜</span> 40~60대 여성 성장 커뮤니티
          </p>
          <h1 className="text-[1.85rem] leading-[1.4] font-black tracking-tight text-ink sm:text-[2.1rem]">
            좋은 습관으로
            <br />
            <span className="text-brand">단단해지는 나</span>
          </h1>
          <p className="text-[1.05rem] text-ink">
            미사시는 <strong>미래를 사는 시간</strong>이에요. 새벽에 책을 읽고, 몸을 움직이고, 하루를 기록하며
            같은 마음의 동년배 여성들과 함께 조금씩 단단해져요.
          </p>
          <ul className="grid grid-cols-2 gap-2 text-[0.95rem] font-bold text-brand">
            {["독서로 내면을", "운동으로 몸을", "기록으로 삶을", "배움으로 미래를"].map((t) => (
              <li key={t} className="whitespace-nowrap rounded-2xl bg-white px-2 py-2.5 text-center shadow-sm">{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. 바로 아래 모집 안내 */}
      <RecruitBanner />

      {/* 3. 미·사·시 */}
      <section className="container-m py-10" aria-labelledby="philosophy-title">
        <h2 id="philosophy-title" className="h2">미사시라는 이름에 담은 마음</h2>
        <ul className="mt-6 flex flex-col gap-3">
          {PHILOSOPHY.map((p) => (
            <li key={p.char} className="card flex items-center gap-4">
              <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand text-[1.5rem] font-black text-white">
                {p.char}
              </span>
              <div>
                <h3 className="h3 text-brand">{p.word}</h3>
                <p className="mt-1 text-ink">{p.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. 미사시의 한 달 */}
      <section className="bg-brand-soft py-10" aria-labelledby="month-title">
        <div className="container-m">
          <h2 id="month-title" className="h2">미사시의 한 달은 이렇게 흘러가요</h2>
          <ol className="mt-6 flex flex-col gap-3">
            {MONTH.map((m) => (
              <li key={m.day} className="flex items-center gap-4 rounded-3xl bg-white p-4">
                <span className="w-16 shrink-0 text-center text-[1.4rem] font-black text-brand">{m.day}</span>
                <span>
                  <span className="block text-[1.05rem] font-bold text-ink">{m.title}</span>
                  {"desc" in m && m.desc && <span className="block text-[0.95rem] text-ink-soft">{m.desc}</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[0.95rem] text-ink">{MONTH_NOTE}</p>
        </div>
      </section>

      {/* 5. 새벽 시간표 */}
      <section className="container-m py-10" aria-labelledby="dawn-title">
        <h2 id="dawn-title" className="h2">미사시의 새벽</h2>
        <p className="lead mt-2 text-ink">매일 04:30, 줌이 열려요. 참여 시간은 각자 정해요.</p>
        <ul className="mt-6 flex flex-col gap-3">
          {DAWN.map((d) => (
            <li key={d.title} className="card">
              <p className="text-[1.15rem] font-black text-brand">{d.time}</p>
              <h3 className="h3 mt-1">{d.title}</h3>
              <p className="mt-1 text-ink">{d.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 6. 챌린지 */}
      <section className="bg-brand-soft py-10" aria-labelledby="challenge-title">
        <div className="container-m">
          <h2 id="challenge-title" className="h2">함께할 수 있는 챌린지</h2>
          <p className="mt-2 text-ink">
            소속팀은 없어요. <strong className="text-brand">다섯 가지 중 1개 이상은 꼭 선택</strong>하고, 여러 개를 함께해도 좋아요.
          </p>
          <ul className="mt-6 flex flex-col gap-3">
            {CHALLENGES.map((c) => (
              <li key={c.id} className="flex items-center gap-4 rounded-3xl bg-white p-4">
                <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl">{c.emoji}</span>
                <span>
                  <span className="block text-[1.05rem] font-bold text-ink">{c.name}</span>
                  <span className="block text-[0.95rem] text-ink">{c.desc}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[0.95rem] text-ink">연금·AI 수업은 멤버십에 포함돼 있고, 원하면 함께 선택할 수 있어요.</p>
        </div>
      </section>

      {/* 7. 다섯 가지 약속 */}
      <section className="container-m py-10" aria-labelledby="promise-title">
        <h2 id="promise-title" className="h2">미사시의 다섯 가지 약속</h2>
        <p className="mt-2 text-ink">모두가 편안하고 따뜻하고 안전하게 함께 성장하기 위한 약속이에요.</p>
        <ol className="mt-6 flex flex-col gap-3">
          {PROMISES.map((p, i) => (
            <li key={p.title} className="card flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-black text-white">{i + 1}</span>
              <div>
                <h3 className="h3">{p.title}</h3>
                <p className="mt-1 text-ink">{p.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 8. 자주 묻는 질문 */}
      <section className="bg-brand-soft py-10" aria-labelledby="faq-title">
        <div className="container-m">
          <h2 id="faq-title" className="h2">자주 묻는 질문</h2>
          <div className="mt-6 flex flex-col gap-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-3xl bg-white p-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-[1.05rem] font-bold text-ink">
                  {f.q}
                  <span aria-hidden className="text-brand transition-transform group-open:rotate-180">⌄</span>
                </summary>
                <p className="mt-3 text-ink">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 9. 마지막 신청 버튼 */}
      <section className="container-m py-10">
        <div className="rounded-3xl border-2 border-brand p-6 text-center">
          <h2 className="h2">2027년, 좋은 습관을 함께 만들어요</h2>
          <p className="mt-2 text-ink">신청 마감 {RECRUIT.schedule[0].date}</p>
          <Link href="/apply" className="btn-primary mt-5 min-h-[58px] text-[1.1rem]">
            {RECRUIT.year} 멤버십 신청하기
          </Link>
        </div>
      </section>
    </>
  );
}
