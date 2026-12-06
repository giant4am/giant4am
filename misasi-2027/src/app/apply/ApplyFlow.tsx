"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  DRAFT_STORAGE_KEY,
  EMPTY_DRAFT,
  formatPhone,
  PARTICIPATION_OPTIONS,
  ROLE_OPTIONS,
  SUBMITTED_STORAGE_KEY,
  TIME_OPTIONS,
  validateDraft,
  type ApplicationDraft,
  type FieldErrors,
} from "@/lib/application";
import { DIAGNOSIS_STORAGE_KEY, type DiagnosisResult } from "@/data/diagnosis";
import { LABS, LAB_MAP, LAB_PRINCIPLES, isLabId } from "@/data/labs";
import { PENDING_TEXT, RECRUIT_STATUS_LABEL, type SiteSettings } from "@/lib/settings";
import { Progress } from "@/components/Progress";
import { ChoiceGroup, FieldError, TextField } from "@/components/Fields";
import { loadJSON, removeKey, saveJSON } from "@/lib/storage";

const STEPS = ["신청 유형", "기본 정보", "가입 동기", "희망 연구소", "활동 방식", "동의 및 확인"];

export type Submitted = { receiptNo: string; nickname: string; isTest: boolean; at: string };

const label = (opts: { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label ?? "-";

export function ApplyFlow() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [d, setD] = useState<ApplicationDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [submitted, setSubmitted] = useState<Submitted | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [live, setLive] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 1) 임시저장·진단 결과 불러오기
  useEffect(() => {
    const saved = loadJSON<{ draft: ApplicationDraft; step: number }>(DRAFT_STORAGE_KEY);
    const diag = loadJSON<DiagnosisResult>(DIAGNOSIS_STORAGE_KEY);
    let draft = saved?.draft ? { ...EMPTY_DRAFT, ...saved.draft } : EMPTY_DRAFT;
    if (diag && !draft.labFirst) {
      // 진단 결과로 미리 채우기 (언제든 바꿀 수 있음)
      draft = {
        ...draft,
        labFirst: isLabId(diag.primary) ? diag.primary : "",
        labSecond: isLabId(diag.secondary) ? diag.secondary : "",
        availableTimes: draft.availableTimes.length ? draft.availableTimes : (diag.answers.time ?? []),
        participation: draft.participation || diag.participation,
        role: draft.role || (diag.answers.role?.[0] ?? ""),
      };
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장값 복원은 마운트 후에만 가능
      setPrefilled(true);
    }
    setD(draft);
    setStep(saved?.step && saved.step < STEPS.length ? saved.step : 0);
    setDiagnosis(diag);
    setSubmitted(loadJSON<Submitted>(SUBMITTED_STORAGE_KEY));
    setReady(true);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => {
        if (j.settings) setSettings(j.settings);
        setLive(Boolean(j.live));
      })
      .catch(() => undefined);
  }, []);

  // 2) 입력할 때마다 임시저장 → 뒤로 가거나 새로고침해도 유지
  useEffect(() => {
    if (ready) saveJSON(DRAFT_STORAGE_KEY, { draft: d, step });
  }, [d, step, ready]);

  useEffect(() => {
    if (ready) headingRef.current?.focus({ preventScroll: true });
  }, [step, ready]);

  function set<K extends keyof ApplicationDraft>(k: K, v: ApplicationDraft[K]) {
    setD((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  }

  function go(n: number) {
    setStep(n);
    setServerError("");
    window.scrollTo({ top: 0 });
  }

  function next() {
    const e = validateDraft(d, step);
    if (Object.keys(e).length) {
      setErrors(e);
      const first = Object.keys(e)[0];
      window.setTimeout(() => document.getElementById(first)?.focus(), 0);
      return;
    }
    setErrors({});
    go(step + 1);
  }

  async function submit() {
    if (sending) return;
    const e = validateDraft(d);
    if (Object.keys(e).length) {
      setErrors(e);
      for (let i = 0; i < STEPS.length; i++) {
        if (Object.keys(validateDraft(d, i)).length) return go(i);
      }
      return;
    }
    setSending(true);
    setServerError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft: d, diagnosis: diagnosis ? { answers: diagnosis.answers } : null }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (j.fields) {
          setErrors(j.fields);
          for (let i = 0; i < STEPS.length; i++) if (Object.keys(validateDraft(d, i)).length) return go(i);
        }
        setServerError(j.error ?? "신청을 보내지 못했어요. 잠시 후 다시 눌러주세요.");
        return;
      }
      const s: Submitted = { receiptNo: j.receiptNo, nickname: j.nickname, isTest: j.isTest, at: new Date().toISOString() };
      saveJSON(SUBMITTED_STORAGE_KEY, s);
      removeKey(DRAFT_STORAGE_KEY);
      router.push(`/apply/complete?no=${encodeURIComponent(j.receiptNo)}`);
    } catch {
      setServerError("인터넷 연결을 확인하고 다시 눌러주세요. 입력하신 내용은 그대로 남아 있어요.");
    } finally {
      setSending(false);
    }
  }

  if (!ready) {
    return <div className="container-m py-16 text-center text-ink-soft">신청서를 준비하고 있어요…</div>;
  }

  const closed = live && settings && settings.recruitStatus !== "open";
  if (closed) {
    return (
      <div className="container-m py-12">
        <h1 className="h1">지금은 {RECRUIT_STATUS_LABEL[settings.recruitStatus]}이에요</h1>
        <p className="lead mt-3">모집 기간: {settings.recruitPeriod || PENDING_TEXT}</p>
        <p className="mt-2 text-ink-soft">모집이 시작되면 이곳에서 신청하실 수 있어요.</p>
        <Link href="/diagnosis" className="btn-primary mt-8">
          그동안 나에게 맞는 연구소 찾아보기
        </Link>
      </div>
    );
  }

  return (
    <div className="container-m py-8">
      {submitted && step === 0 && (
        <div className="mb-6 rounded-2xl border-2 border-brand bg-brand-soft p-4 text-[0.95rem]">
          <p className="font-bold text-brand">이 기기에서 이미 신청하신 기록이 있어요</p>
          <p className="mt-1">
            접수번호 <strong>{submitted.receiptNo}</strong> · {submitted.nickname}님
          </p>
          <p className="mt-1 text-ink-soft">가족 등 다른 분의 신청서라면 아래에서 계속 작성하시면 돼요.</p>
        </div>
      )}

      <Progress current={step + 1} total={STEPS.length} label={`${step + 1}단계 / ${STEPS.length}단계 · ${STEPS[step]}`} />

      <form
        className="mt-8 flex flex-col gap-7"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) next();
          else submit();
        }}
      >
        {step === 0 && (
          <>
            <div>
              <h1 ref={headingRef} tabIndex={-1} className="h1 outline-none">
                2027 멤버십 신청서
              </h1>
              <p className="lead mt-2">6단계, 약 5분 걸려요. 입력한 내용은 이 기기에 자동으로 임시저장돼요.</p>
            </div>
            {settings && (
              <dl className="grid gap-2 rounded-2xl bg-brand-soft p-4 text-[0.95rem]">
                <div className="flex gap-2"><dt className="w-20 shrink-0 font-bold text-brand">모집 기간</dt><dd>{settings.recruitPeriod || PENDING_TEXT}</dd></div>
                <div className="flex gap-2"><dt className="w-20 shrink-0 font-bold text-brand">회비</dt><dd>{settings.membershipFee || PENDING_TEXT}</dd></div>
              </dl>
            )}
            <ChoiceGroup
              id="memberType"
              legend="어떤 신청이신가요?"
              value={d.memberType}
              onChange={(v) => set("memberType", v as ApplicationDraft["memberType"])}
              error={errors.memberType}
              options={[
                { value: "new", icon: "🌱", label: "처음 신청해요 (신규 멤버)" },
                { value: "returning", icon: "💜", label: "2026년에도 함께했어요 (기존 멤버 재등록)", desc: "기존 활동 기록은 그대로 이어져요" },
              ]}
            />
          </>
        )}

        {step === 1 && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="h2 outline-none">기본 정보를 알려주세요</h1>
            {d.memberType === "returning" && (
              <p className="-mt-3 rounded-2xl bg-brand-soft p-3 text-[0.9rem]">
                기존 활동 기록과 연결할 수 있도록 <strong>2026년에 쓰시던 연락처</strong>로 적어주세요.
              </p>
            )}
            <TextField id="name" label="이름" value={d.name} onChange={(v) => set("name", v)} error={errors.name} autoComplete="name" placeholder="홍길동" maxLength={30} />
            <TextField id="nickname" label="닉네임" hint="미사시 안에서 불릴 이름이에요." value={d.nickname} onChange={(v) => set("nickname", v)} error={errors.nickname} autoComplete="nickname" placeholder="예) 새벽거인" maxLength={20} />
            <TextField id="phone" label="휴대폰 번호" hint="안내 문자를 보내드리고, 중복 신청을 확인하는 데 사용해요." value={d.phone} onChange={(v) => set("phone", formatPhone(v))} error={errors.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" maxLength={13} />
            <TextField id="email" label="이메일" value={d.email} onChange={(v) => set("email", v.trim())} error={errors.email} type="email" inputMode="email" autoComplete="email" placeholder="misasi@naver.com" maxLength={100} />
          </>
        )}

        {step === 2 && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="h2 outline-none">미사시와 함께하고 싶은 이유는요?</h1>
            <TextField
              id="motivation"
              label="가입 동기"
              hint="한두 문장이면 충분해요. 솔직한 마음을 들려주세요."
              value={d.motivation}
              onChange={(v) => set("motivation", v)}
              error={errors.motivation}
              placeholder="예) 매번 혼자 운동을 결심했다가 일주일을 못 넘겼어요. 함께 기록하면서 1년을 꾸준히 해보고 싶어요."
              maxLength={1000}
              multiline
            />
          </>
        )}

        {step === 3 && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="h2 outline-none">어느 연구소에서 활동하고 싶으세요?</h1>
            {prefilled && diagnosis && (
              <p className="-mt-3 rounded-2xl bg-brand-soft p-3 text-[0.9rem]">
                🧭 진단 결과(추천: {LAB_MAP[diagnosis.primary].name})를 바탕으로 미리 골라두었어요. 자유롭게 바꾸셔도 돼요.
              </p>
            )}
            {!diagnosis && (
              <p className="-mt-3 text-[0.9rem] text-ink-soft">
                고민되시면 <Link href="/diagnosis" className="font-bold text-brand underline">3분 활동 진단</Link>을 먼저 해보세요. 입력한 내용은 그대로 남아요.
              </p>
            )}
            <ChoiceGroup
              id="labFirst"
              legend="1순위 희망 연구소"
              hint="정식 멤버는 한 곳에 소속돼요."
              value={d.labFirst}
              onChange={(v) => {
                set("labFirst", v as ApplicationDraft["labFirst"]);
                if (d.labSecond === v) set("labSecond", "");
              }}
              error={errors.labFirst}
              options={LABS.map((l) => ({ value: l.id, icon: l.emoji, label: l.name }))}
            />
            <ChoiceGroup
              id="labSecond"
              legend={<>2순위 희망 연구소 <span className="text-[0.85rem] font-medium text-ink-soft">(선택)</span></>}
              value={d.labSecond}
              onChange={(v) => set("labSecond", (d.labSecond === v ? "" : v) as ApplicationDraft["labSecond"])}
              error={errors.labSecond}
              options={LABS.filter((l) => l.id !== d.labFirst).map((l) => ({ value: l.id, icon: l.emoji, label: l.name }))}
            />
            <TextField id="interests" label="세부 관심 분야" optional hint="연구소 안에서 특히 해보고 싶은 것이 있다면 적어주세요." value={d.interests} onChange={(v) => set("interests", v)} error={errors.interests} placeholder="예) 연금 조회, ISA 계좌 공부" maxLength={500} />
            <TextField id="freeActivities" label="자유 참여 희망 활동" optional hint="소속 연구소 외에 함께해보고 싶은 활동을 적어주세요." value={d.freeActivities} onChange={(v) => set("freeActivities", v)} error={errors.freeActivities} placeholder="예) 기록·창작연구소의 필사 모임" maxLength={500} />
          </>
        )}

        {step === 4 && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="h2 outline-none">어떻게 활동하실 수 있나요?</h1>
            <ChoiceGroup
              id="availableTimes"
              legend="활동 가능한 시간"
              hint="해당하는 시간을 모두 골라주세요."
              multiple
              value={d.availableTimes}
              onChange={(v) =>
                set("availableTimes", d.availableTimes.includes(v) ? d.availableTimes.filter((t) => t !== v) : [...d.availableTimes, v])
              }
              error={errors.availableTimes}
              options={TIME_OPTIONS}
            />
            <ChoiceGroup
              id="participation"
              legend="참여 방식"
              hint="Zoom이 어려우면 글(서면)로 참여해도 똑같이 인정돼요."
              value={d.participation}
              onChange={(v) => set("participation", v)}
              error={errors.participation}
              options={PARTICIPATION_OPTIONS}
            />
            <ChoiceGroup
              id="role"
              legend="역할 희망"
              value={d.role}
              onChange={(v) => set("role", v)}
              error={errors.role}
              options={ROLE_OPTIONS}
            />
          </>
        )}

        {step === 5 && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="h2 outline-none">마지막으로 확인해 주세요</h1>

            <section className="card" aria-label="입력 내용 요약">
              <dl className="flex flex-col gap-3 text-[0.95rem]">
                {[
                  ["신청 유형", d.memberType === "new" ? "신규 멤버" : "기존 멤버 재등록", 0],
                  ["이름 / 닉네임", `${d.name} / ${d.nickname}`, 1],
                  ["연락처", d.phone, 1],
                  ["이메일", d.email, 1],
                  ["희망 연구소", `${isLabId(d.labFirst) ? LAB_MAP[d.labFirst].name : "-"}${isLabId(d.labSecond) ? ` → ${LAB_MAP[d.labSecond].name}` : ""}`, 3],
                  ["활동 시간", d.availableTimes.map((t) => label(TIME_OPTIONS, t)).join(", "), 4],
                  ["참여 방식", label(PARTICIPATION_OPTIONS, d.participation), 4],
                  ["역할 희망", label(ROLE_OPTIONS, d.role), 4],
                ].map(([k, v, s]) => (
                  <div key={k as string} className="flex items-start gap-3 border-b border-brand-line pb-3 last:border-0 last:pb-0">
                    <dt className="w-24 shrink-0 font-bold text-ink-soft">{k}</dt>
                    <dd className="flex-1 break-all">{v}</dd>
                    <button type="button" className="shrink-0 rounded-lg px-2 py-1 text-[0.85rem] font-bold text-brand underline" onClick={() => go(s as number)}>
                      고치기
                    </button>
                  </div>
                ))}
              </dl>
            </section>

            <section className="rounded-2xl bg-brand-soft p-4">
              <h2 className="h3 text-brand">미사시 운영 원칙</h2>
              <ul className="mt-2 flex flex-col gap-1 text-[0.9rem]">
                {LAB_PRINCIPLES.map((p) => (
                  <li key={p} className="flex gap-2"><span aria-hidden>•</span>{p}</li>
                ))}
                <li className="flex gap-2"><span aria-hidden>•</span>서로의 속도와 선택을 존중하고, 따뜻한 말로 소통해요.</li>
              </ul>
            </section>
            <div>
              <label className="choice">
                <input id="agreePrinciples" type="checkbox" className="h-6 w-6 shrink-0 accent-[#470070]" checked={d.agreePrinciples} onChange={(e) => set("agreePrinciples", e.target.checked)} aria-describedby={errors.agreePrinciples ? "agreePrinciples-error" : undefined} />
                <span>[필수] 미사시 운영 원칙에 동의해요</span>
              </label>
              <FieldError id="agreePrinciples-error" msg={errors.agreePrinciples} />
            </div>

            <section className="rounded-2xl border border-brand-line p-4 text-[0.9rem]">
              <h2 className="h3">개인정보 수집·이용 안내</h2>
              <dl className="mt-2 flex flex-col gap-1">
                <div><dt className="inline font-bold">수집 항목: </dt><dd className="inline">이름, 닉네임, 연락처, 이메일, 가입 동기, 진단 결과, 희망 연구소·활동 정보</dd></div>
                <div><dt className="inline font-bold">이용 목적: </dt><dd className="inline">멤버십 신청 확인, 연구소 배정, 활동 안내 연락, 중복 신청 방지</dd></div>
                <div><dt className="inline font-bold">보유 기간: </dt><dd className="inline">{settings?.privacyRetention || "운영진 확정 후 안내 (확정 전 테스트 기간)"}</dd></div>
              </dl>
              <p className="mt-2 text-ink-soft">동의하지 않으실 수 있지만, 이 경우 신청이 어려워요. <Link href="/privacy" className="font-bold text-brand underline" target="_blank">자세히 보기</Link></p>
            </section>
            <div>
              <label className="choice">
                <input id="agreePrivacy" type="checkbox" className="h-6 w-6 shrink-0 accent-[#470070]" checked={d.agreePrivacy} onChange={(e) => set("agreePrivacy", e.target.checked)} aria-describedby={errors.agreePrivacy ? "agreePrivacy-error" : undefined} />
                <span>[필수] 개인정보 수집·이용에 동의해요</span>
              </label>
              <FieldError id="agreePrivacy-error" msg={errors.agreePrivacy} />
            </div>

            {!live && (
              <p className="rounded-2xl bg-[#fff7e6] p-3 text-[0.9rem] text-[#7a4b00]">
                🛠️ 지금은 테스트 기간이라 신청서가 <strong>테스트용</strong>으로 저장돼요. 실제 개인정보는 입력하지 말아 주세요.
              </p>
            )}
          </>
        )}

        {serverError && (
          <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-[0.95rem] font-semibold text-danger">
            ⚠️ {serverError}
          </p>
        )}

        <div className="flex gap-3">
          {step > 0 && (
            <button type="button" className="btn-ghost flex-1" onClick={() => go(step - 1)}>
              ← 이전
            </button>
          )}
          <button type="submit" className="btn-primary flex-[2]" disabled={sending}>
            {step < STEPS.length - 1 ? "다음 →" : sending ? "보내는 중…" : "신청서 보내기"}
          </button>
        </div>
      </form>
    </div>
  );
}
