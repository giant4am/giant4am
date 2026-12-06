import Link from "next/link";
import { LABS } from "@/data/labs";

const VALUES = [
  { icon: "📝", title: "기록", desc: "오늘 한 일을 짧게라도 남겨요. 쌓인 기록이 나의 변화를 보여줘요." },
  { icon: "🏃‍♀️", title: "실천", desc: "거창한 계획보다 오늘 10분. 작게 시작해서 꾸준히 이어가요." },
  { icon: "🤝", title: "연결", desc: "같은 고민을 가진 동년배 여성들과 서로 응원하며 함께 가요." },
  { icon: "🌱", title: "성장", desc: "남과 비교하지 않고, 지난달의 나와 비교하며 자라요." },
];

const STEPS = [
  { no: 1, title: "3분 활동 진단", desc: "몇 가지 질문에 답하면 나에게 맞는 연구소와 참여 방법을 알려드려요." },
  { no: 2, title: "2027 멤버십 신청", desc: "신청서를 작성하면 접수번호가 바로 나와요. 이전 단계로 돌아가도 입력한 내용은 그대로예요." },
  { no: 3, title: "연구소에서 시작", desc: "1인 1연구소에 소속되어 나만의 성장 목표를 세우고, 다른 연구소 활동도 자유롭게 참여해요." },
];

export default function Home() {
  return (
    <>
      {/* 히어로: 한 화면에 하나의 핵심 행동 */}
      <section className="bg-gradient-to-b from-brand-soft to-white">
        <div className="container-m flex flex-col gap-6 pt-10 pb-12">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-1.5 text-[0.85rem] font-bold text-brand shadow-sm">
            <span aria-hidden>💜</span> 40~60대 여성 성장 커뮤니티
          </p>
          <h1 className="text-[1.75rem] leading-[1.4] font-black tracking-tight text-ink sm:text-[2rem]">
            혼자서는 작심삼일,
            <br />
            <span className="text-brand">함께라서 1년을 이어가요</span>
          </h1>
          <p className="lead">
            건강, 노후 준비, AI 활용, 관계, 기록. 미루기만 했던 나의 성장 과제를 같은 마음의
            동년배 여성들과 매일 조금씩 실천하는 곳, <strong className="text-brand">미사시</strong>예요.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/diagnosis" className="btn-primary">
              <span aria-hidden>🧭</span> 나에게 맞는 연구소 찾기 (3분)
            </Link>
            <Link href="/apply" className="py-2 text-center text-[0.95rem] font-bold text-brand underline underline-offset-4">
              진단 없이 바로 2027 멤버십 신청하기
            </Link>
          </div>
        </div>
      </section>

      {/* 미사시는 이런 곳 */}
      <section className="container-m py-10" aria-labelledby="values-title">
        <h2 id="values-title" className="h2">미사시에서는 이렇게 달라져요</h2>
        <p className="lead mt-2">배움이 실천으로, 실천이 성장으로, 성장이 나눔으로 이어져요.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {VALUES.map((v) => (
            <li key={v.title} className="card flex gap-4">
              <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl">
                {v.icon}
              </span>
              <div>
                <h3 className="h3">{v.title}</h3>
                <p className="mt-1 text-[0.95rem] text-ink-soft">{v.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 5대 연구소 */}
      <section className="bg-brand-soft py-10" aria-labelledby="labs-title">
        <div className="container-m">
          <h2 id="labs-title" className="h2">관심사별 5대 성장연구소</h2>
          <p className="lead mt-2">한 곳에 소속되고, 다른 연구소 활동도 자유롭게 참여할 수 있어요.</p>
          <ul className="mt-6 flex flex-col gap-3">
            {LABS.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/labs#${l.id}`}
                  className="flex min-h-[72px] items-center gap-4 rounded-3xl border border-brand-line bg-white p-4 hover:border-brand"
                >
                  <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl">
                    {l.emoji}
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold text-ink">{l.name}</span>
                    <span className="block text-[0.92rem] text-ink-soft">{l.short}</span>
                  </span>
                  <span aria-hidden className="text-brand">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 참여 방법 */}
      <section className="container-m py-10" aria-labelledby="steps-title">
        <h2 id="steps-title" className="h2">이렇게 시작해요</h2>
        <ol className="mt-6 flex flex-col gap-3">
          {STEPS.map((s) => (
            <li key={s.no} className="card flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-black text-white">
                {s.no}
              </span>
              <div>
                <h3 className="h3">{s.title}</h3>
                <p className="mt-1 text-[0.95rem] text-ink-soft">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-4 rounded-3xl bg-brand-soft p-5 text-[0.95rem] text-ink">
          <p className="font-bold text-brand">📝 Zoom이 어려워도 괜찮아요</p>
          <p className="mt-1">화상모임에 들어오기 어려운 날은 글(서면)로 참여해도 똑같이 인정돼요.</p>
        </div>
      </section>

      {/* 마지막 행동 유도 */}
      <section className="container-m pb-4">
        <div className="rounded-3xl bg-brand p-6 text-white">
          <h2 className="text-[1.3rem] font-bold leading-snug">어떤 연구소가 맞을지 고민되시나요?</h2>
          <p className="mt-2 text-[0.95rem] text-white/85">
            9개의 질문에 답하면 추천 연구소, 추천 활동, 나에게 맞는 참여 방식을 알려드려요.
          </p>
          <Link href="/diagnosis" className="btn mt-5 bg-white text-brand hover:bg-brand-soft">
            <span aria-hidden>🧭</span> 3분 활동 진단 시작하기
          </Link>
        </div>
      </section>
    </>
  );
}
