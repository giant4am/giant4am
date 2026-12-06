"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  computeResult,
  DIAGNOSIS_STORAGE_KEY,
  getLabel,
  PARTICIPATION_TEXT,
  QUESTIONS,
  type Answers,
  type DiagnosisResult,
} from "@/data/diagnosis";
import { LAB_MAP } from "@/data/labs";
import { Progress } from "@/components/Progress";
import { loadJSON, removeKey, saveJSON } from "@/lib/storage";

const PROGRESS_KEY = "misasi.diagnosis.progress.v1";

type Saved = { answers: Answers; step: number };

export function DiagnosisFlow() {
  // step: -1 = 시작 화면, 0..n-1 = 질문, n = 결과
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [hasSaved, setHasSaved] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const prev = loadJSON<DiagnosisResult>(DIAGNOSIS_STORAGE_KEY);
    const progress = loadJSON<Saved>(PROGRESS_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장값 복원은 마운트 후에만 가능
    if (prev) setResult(prev);
    if (progress && Object.keys(progress.answers).length) {
      setAnswers(progress.answers);
      setHasSaved(true);
    }
  }, []);

  useEffect(() => {
    if (step >= 0 && step < QUESTIONS.length) saveJSON(PROGRESS_KEY, { answers, step });
  }, [answers, step]);

  useEffect(() => {
    // 질문이 바뀌면 화면읽기 사용자를 위해 제목으로 초점 이동
    if (step >= 0) headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const total = QUESTIONS.length;

  if (step === -1 && result) {
    return <ResultView result={result} onRestart={() => { setResult(null); setAnswers({}); removeKey(PROGRESS_KEY); setStep(0); }} />;
  }

  if (step === -1) {
    return (
      <div className="container-m py-10">
        <p className="font-bold text-brand-mid">나에게 맞는 활동 찾기</p>
        <h1 className="h1 mt-1">9개의 질문으로 나에게 맞는 연구소를 찾아보세요</h1>
        <ul className="mt-6 flex flex-col gap-3 text-[1rem]">
          <li className="flex gap-3"><span aria-hidden>⏱️</span> 약 3분 걸려요</li>
          <li className="flex gap-3"><span aria-hidden>👆</span> 답을 누르면 바로 다음 질문으로 넘어가요</li>
          <li className="flex gap-3"><span aria-hidden>↩️</span> 이전 질문으로 돌아가도 고른 답은 그대로예요</li>
        </ul>
        <div className="mt-6 rounded-2xl bg-brand-soft p-4 text-[0.9rem] text-ink-soft">
          이 진단은 <strong className="text-ink">검증된 심리검사가 아니에요.</strong> 활동을 고를 때 참고하실 수 있도록
          만든 자료이며, 결과와 관계없이 원하는 연구소에 자유롭게 신청하실 수 있어요.
        </div>
        <div className="mt-8 flex flex-col gap-3">
          <button type="button" className="btn-primary" onClick={() => setStep(0)}>
            {hasSaved ? "이어서 진단하기" : "진단 시작하기"}
          </button>
          {hasSaved && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => { setAnswers({}); removeKey(PROGRESS_KEY); setHasSaved(false); setStep(0); }}
            >
              처음부터 다시 하기
            </button>
          )}
        </div>
      </div>
    );
  }

  if (step >= total && result) {
    return <ResultView result={result} onRestart={() => { setResult(null); setAnswers({}); removeKey(PROGRESS_KEY); setStep(0); }} />;
  }

  const q = QUESTIONS[step];
  const picked = answers[q.id] ?? [];
  const max = q.multi ?? 1;

  function finish(next: Answers) {
    const r = computeResult(next);
    saveJSON(DIAGNOSIS_STORAGE_KEY, r);
    removeKey(PROGRESS_KEY);
    setResult(r);
    setStep(total);
    window.scrollTo({ top: 0 });
  }

  function choose(value: string) {
    if (max === 1) {
      const next = { ...answers, [q.id]: [value] };
      setAnswers(next);
      // 하나만 고르는 질문은 바로 다음으로
      window.setTimeout(() => {
        if (step + 1 >= total) finish(next);
        else setStep(step + 1);
        window.scrollTo({ top: 0 });
      }, 180);
      return;
    }
    const has = picked.includes(value);
    let nextPicked = has ? picked.filter((v) => v !== value) : [...picked, value];
    if (nextPicked.length > max) nextPicked = nextPicked.slice(nextPicked.length - max);
    setAnswers({ ...answers, [q.id]: nextPicked });
  }

  return (
    <div className="container-m py-8">
      <Progress current={step + 1} total={total} label={`${step + 1}번째 질문 / 전체 ${total}개`} />
      <p className="mt-8 text-[0.9rem] font-bold text-brand-mid">{q.category}</p>
      <h1 ref={headingRef} tabIndex={-1} className="h2 mt-1 outline-none">
        {q.title}
      </h1>
      {q.help && <p className="mt-2 text-[0.95rem] text-ink-soft">{q.help}</p>}

      <div role={max === 1 ? "radiogroup" : "group"} aria-label={q.title} className="mt-6 flex flex-col gap-3">
        {q.options.map((o) => {
          const on = picked.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              role={max === 1 ? "radio" : "checkbox"}
              aria-checked={on}
              className="choice"
              onClick={() => choose(o.value)}
            >
              {o.icon && <span aria-hidden className="text-2xl">{o.icon}</span>}
              <span className="flex-1">{o.label}</span>
              {on && <span aria-hidden className="text-brand">✔</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex gap-3">
        <button
          type="button"
          className="btn-ghost flex-1"
          onClick={() => { setStep(step - 1); window.scrollTo({ top: 0 }); }}
        >
          ← 이전
        </button>
        {max > 1 && (
          <button
            type="button"
            className="btn-primary flex-[2]"
            disabled={picked.length === 0}
            onClick={() => {
              if (step + 1 >= total) finish(answers);
              else { setStep(step + 1); window.scrollTo({ top: 0 }); }
            }}
          >
            다음 →
          </button>
        )}
      </div>
    </div>
  );
}

const LEARNING_TIP: Record<string, string> = {
  read: "책·자료를 함께 읽고 나만의 언어로 정리하는 활동",
  talk: "소모임에서 이야기를 나누며 배우는 활동",
  do: "직접 따라 해 보는 실습형 활동",
  watch: "영상 자료로 내 속도에 맞춰 따라 하는 활동",
};
const PRACTICE_TIP: Record<string, string> = {
  daily: "매일 10분 실천 인증으로 습관 만들기",
  weekly: "주 2~3회 실천 기록으로 리듬 만들기",
  deadline: "기간이 정해진 한달 챌린지로 몰입하기",
  unsure: "부담 없는 한달기록부터 가볍게 시작하기",
};
const ROLE_TIP: Record<string, string> = {
  leader: "팀 리더 역할에 관심이 있으시군요. 신청서에서 역할 희망을 꼭 표시해 주세요.",
  supporter: "기록·안내·응원 역할은 팀에 큰 힘이 돼요. 신청서에서 역할 희망을 표시해 주세요.",
  member: "지금은 참여에 집중하셔도 충분해요. 역할은 언제든 나중에 정할 수 있어요.",
};

function ResultView({ result, onRestart }: { result: DiagnosisResult; onRestart: () => void }) {
  const primary = LAB_MAP[result.primary];
  const secondary = LAB_MAP[result.secondary];
  const a = result.answers;
  const part = PARTICIPATION_TEXT[result.participation];
  const learning = a.learning?.[0];
  const practice = a.practice?.[0];
  const role = a.role?.[0];
  const times = (a.time ?? []).map((t) => getLabel("time", t));

  return (
    <div className="container-m py-10">
      <p className="font-bold text-brand-mid">진단 결과</p>
      <h1 className="h1 mt-1">
        나에게 잘 맞는 연구소는
        <br />
        <span className="text-brand">
          {primary.emoji} {primary.name}
        </span>
        예요
      </h1>

      <section className="card mt-6 border-2 border-brand">
        <p className="text-[0.85rem] font-bold text-brand-mid">추천 1순위</p>
        <h2 className="h2 mt-1">{primary.emoji} {primary.name}</h2>
        <p className="mt-2 text-[0.95rem] text-ink-soft">{primary.forWhom}</p>
        <p className="mt-4 text-[0.9rem] font-bold">이런 활동부터 시작해 보세요</p>
        <ul className="mt-2 flex flex-col gap-2">
          {primary.examples.slice(0, 3).map((e) => (
            <li key={e} className="flex gap-2 text-[0.95rem]"><span aria-hidden className="text-brand">✔</span>{e}</li>
          ))}
        </ul>
      </section>

      <section className="card mt-4">
        <p className="text-[0.85rem] font-bold text-brand-mid">함께 둘러보면 좋은 연구소</p>
        <h2 className="h3 mt-1">{secondary.emoji} {secondary.name}</h2>
        <p className="mt-1 text-[0.95rem] text-ink-soft">{secondary.short}. 소속 연구소가 아니어도 자유롭게 참여할 수 있어요.</p>
      </section>

      <section className="mt-4 rounded-3xl bg-brand-soft p-5">
        <h2 className="h3 text-brand">나에게 맞는 참여 방법</h2>
        <dl className="mt-3 flex flex-col gap-3 text-[0.95rem]">
          <div>
            <dt className="font-bold">📍 참여 방식</dt>
            <dd>{part.title} — {part.desc}</dd>
          </div>
          {learning && (
            <div>
              <dt className="font-bold">📚 잘 맞는 활동 형태</dt>
              <dd>{LEARNING_TIP[learning]}</dd>
            </div>
          )}
          {practice && (
            <div>
              <dt className="font-bold">🌱 실천 방법</dt>
              <dd>{PRACTICE_TIP[practice]}</dd>
            </div>
          )}
          {times.length > 0 && (
            <div>
              <dt className="font-bold">⏰ 활동 시간</dt>
              <dd>{times.join(", ")}</dd>
            </div>
          )}
          {role && (
            <div>
              <dt className="font-bold">⭐ 역할</dt>
              <dd>{ROLE_TIP[role]}</dd>
            </div>
          )}
        </dl>
      </section>

      <p className="mt-4 text-[0.85rem] text-ink-soft">
        ※ 이 결과는 활동 선택을 돕는 참고 자료예요. 다른 연구소를 원하시면 신청서에서 자유롭게 고르실 수 있어요.
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <Link href="/apply" className="btn-primary">
          <span aria-hidden>📝</span> 이 결과로 2027 멤버십 신청하기
        </Link>
        <button type="button" className="btn-ghost" onClick={onRestart}>
          진단 다시 하기
        </button>
      </div>
    </div>
  );
}
