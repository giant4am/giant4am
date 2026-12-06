import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "미사시 소개",
  description: "미사시(MISASI), 미래를 사는 시간. 40~60대 여성의 기록, 실천, 연결, 성장을 돕는 자기주도 성장 커뮤니티를 소개합니다.",
};

const FLOW = [
  { icon: "📚", title: "배움", desc: "궁금했던 것을 함께 공부해요" },
  { icon: "🏃‍♀️", title: "실천", desc: "배운 것을 매일 작게 해봐요" },
  { icon: "🌱", title: "성장", desc: "쌓인 기록으로 변화를 확인해요" },
  { icon: "🎁", title: "나눔", desc: "나의 성장이 사회적 나눔으로 이어져요" },
];

const PROMISES = [
  { title: "자율과 존중", desc: "무엇을, 얼마나 할지는 내가 정해요. 서로의 속도와 선택을 존중해요." },
  { title: "비교 대신 나의 기록", desc: "다른 사람과 순위를 매기지 않아요. 지난달의 나와 비교해요." },
  { title: "개인별 성장 관리", desc: "나의 목표, 실천 기록, 결과물을 한곳에서 확인할 수 있도록 준비하고 있어요." },
  { title: "참여 방식의 다양성", desc: "Zoom 모임이 어려우면 글(서면)로 참여해도 인정돼요." },
];

export default function AboutPage() {
  return (
    <div className="container-m flex flex-col gap-12 py-10">
      <section>
        <p className="font-bold text-brand-mid">미사시 소개</p>
        <h1 className="h1 mt-1">
          미사시는 <span className="text-brand">‘미래를 사는 시간’</span>이에요
        </h1>
        <p className="lead mt-4">
          미사시(MISASI)는 40~60대 여성이 스스로 정한 성장 목표를 기록하고, 실천하고, 서로 연결되며
          성장하도록 돕는 <strong>자기주도 성장 커뮤니티</strong>예요.
        </p>
        <p className="lead mt-3">
          ‘언젠가 해야지’ 하고 미뤄두었던 건강, 노후 준비, 디지털 배우기, 관계, 나의 이야기 쓰기를
          오늘의 작은 실천으로 바꾸는 시간입니다.
        </p>
      </section>

      <section aria-labelledby="flow-title">
        <h2 id="flow-title" className="h2">미사시가 지키는 성장의 흐름</h2>
        <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FLOW.map((f, i) => (
            <li key={f.title} className="card text-center">
              <span aria-hidden className="text-3xl">{f.icon}</span>
              <p className="mt-2 font-bold text-brand">
                {i + 1}. {f.title}
              </p>
              <p className="mt-1 text-[0.88rem] text-ink-soft">{f.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="promise-title">
        <h2 id="promise-title" className="h2">미사시가 약속하는 것</h2>
        <ul className="mt-5 flex flex-col gap-3">
          {PROMISES.map((p) => (
            <li key={p.title} className="card">
              <h3 className="h3 flex items-center gap-2">
                <span aria-hidden className="text-brand">✔</span> {p.title}
              </h3>
              <p className="mt-1 text-[0.95rem] text-ink-soft">{p.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl bg-brand-soft p-6">
        <h2 className="h3 text-brand">🎁 성장이 나눔이 되는 기부포인트 (준비 중)</h2>
        <p className="mt-2 text-[0.95rem]">
          꾸준한 활동이 포인트로 쌓이고, 그 포인트가 사회공헌으로 이어지는 구조를 준비하고 있어요.
          세부 기준은 확정되면 안내해 드릴게요.
        </p>
      </section>

      <Link href="/labs" className="btn-primary">
        <span aria-hidden>🔬</span> 5대 연구소 살펴보기
      </Link>
    </div>
  );
}
