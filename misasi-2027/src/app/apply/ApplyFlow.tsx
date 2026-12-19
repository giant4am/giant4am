"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CHALLENGE_OPTIONS,
  CORE_VALUE_OPTIONS,
  DRAFT_STORAGE_KEY,
  EMPTY_DRAFT,
  feeFor,
  formatPhone,
  optLabel,
  optLabels,
  PROGRAM_OPTIONS,
  PROMISE_COUNT,
  STEP_NAMES,
  SUBMITTED_STORAGE_KEY,
  validateDraft,
  type ApplicationDraft,
  type FieldErrors,
} from "@/lib/application";
import { PENDING, PROMISES, RECRUIT, won } from "@/data/recruit";
import { PENDING_TEXT, RECRUIT_STATUS_LABEL, type SiteSettings } from "@/lib/settings";
import { Progress } from "@/components/Progress";
import { ChoiceGroup, FieldError, TextField } from "@/components/Fields";
import { AccountBox } from "@/components/AccountBox";
import { loadJSON, removeKey, saveJSON } from "@/lib/storage";

export type Submitted = { receiptNo: string; nickname: string; isTest: boolean; feeKrw?: number; at: string };

function Check(props: { id: string; checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="choice">
        <input
          id={props.id}
          type="checkbox"
          className="h-6 w-6 shrink-0 accent-[#470070]"
          checked={props.checked}
          onChange={(e) => props.onChange(e.target.checked)}
          aria-describedby={props.error ? `${props.id}-error` : undefined}
        />
        <span>{props.children}</span>
      </label>
      <FieldError id={`${props.id}-error`} msg={props.error} />
    </div>
  );
}

export function ApplyFlow() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [d, setD] = useState<ApplicationDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState<Submitted | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [live, setLive] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const last = STEP_NAMES.length - 1;

  // 1) 임시저장 불러오기
  useEffect(() => {
    const saved = loadJSON<{ draft: ApplicationDraft; step: number }>(DRAFT_STORAGE_KEY);
    const draft = saved?.draft ? { ...EMPTY_DRAFT, ...saved.draft } : EMPTY_DRAFT;
    if (draft.promises.length !== PROMISE_COUNT) draft.promises = Array(PROMISE_COUNT).fill(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장값 복원은 마운트 후에만 가능
    setD(draft);
    setStep(saved?.step && saved.step <= last ? saved.step : 0);
    setSubmitted(loadJSON<Submitted>(SUBMITTED_STORAGE_KEY));
    setReady(true);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => {
        if (j.settings) setSettings(j.settings);
        setLive(Boolean(j.live));
      })
      .catch(() => undefined);
  }, [last]);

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

  function toggle(k: "challenges" | "programs", v: string) {
    set(k, d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v]);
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

  function goFirstInvalid() {
    for (let i = 0; i < last; i++) if (Object.keys(validateDraft(d, i)).length) return go(i);
  }

  async function submit() {
    if (sending) return;
    const e = validateDraft(d);
    if (Object.keys(e).length) {
      setErrors(e);
      return goFirstInvalid();
    }
    setSending(true);
    setServerError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft: d }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (j.fields) {
          setErrors(j.fields);
          goFirstInvalid();
        }
        setServerError(j.error ?? "신청을 보내지 못했어요. 잠시 후 다시 눌러주세요.");
        return;
      }
      // 서버 저장이 성공했을 때만 완료 화면으로 이동
      const s: Submitted = {
        receiptNo: j.receiptNo,
        nickname: j.nickname,
        isTest: j.isTest,
        feeKrw: j.feeKrw,
        at: new Date().toISOString(),
      };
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
        <p className="mt-2 text-ink">모집이 시작되면 이곳에서 신청하실 수 있어요.</p>
        <Link href="/" className="btn-primary mt-8">
          미사시 소개 보기
        </Link>
      </div>
    );
  }

  const fee = feeFor(d.memberType);
  const heading = (children: React.ReactNode) => (
    <h1 ref={headingRef} tabIndex={-1} className="h2 outline-none">
      {children}
    </h1>
  );

  return (
    <div className="container-m py-8">
      {submitted && step === 0 && (
        <div className="mb-6 rounded-2xl border-2 border-brand bg-brand-soft p-4 text-[0.95rem]">
          <p className="font-bold text-brand">이 기기에서 이미 신청하신 기록이 있어요</p>
          <p className="mt-1">
            접수번호 <strong>{submitted.receiptNo}</strong> · {submitted.nickname}님
          </p>
          <p className="mt-1 text-ink">가족 등 다른 분의 신청서라면 아래에서 계속 작성하시면 돼요.</p>
        </div>
      )}

      <Progress current={step + 1} total={STEP_NAMES.length} label={`${step + 1}단계 / ${STEP_NAMES.length}단계 · ${STEP_NAMES[step]}`} />

      <form
        className="mt-8 flex flex-col gap-7"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < last) next();
          else submit();
        }}
      >
        {/* 1. 신청 유형 + 일정·회비 */}
        {step === 0 && (
          <>
            <div>
              <h1 ref={headingRef} tabIndex={-1} className="h1 outline-none">
                {RECRUIT.year} 멤버십 신청서
              </h1>
              <p className="lead mt-2 text-ink">7단계, 약 7분 걸려요. 입력한 내용은 이 휴대폰에 자동으로 임시저장돼요.</p>
            </div>
            <dl className="grid gap-2 rounded-2xl bg-brand-soft p-4 text-[1rem]">
              {RECRUIT.schedule.map((s) => (
                <div key={s.title} className="flex justify-between gap-2">
                  <dt className="font-bold text-brand">{s.title}</dt>
                  <dd className="font-bold">{s.date}</dd>
                </div>
              ))}
            </dl>
            <ChoiceGroup
              id="memberType"
              legend="어떤 신청이신가요?"
              value={d.memberType}
              onChange={(v) => set("memberType", v as ApplicationDraft["memberType"])}
              error={errors.memberType}
              options={[
                { value: "returning", icon: "💜", label: `기존 멤버 · 연 ${won(RECRUIT.fees[0].amount)}`, desc: "2026년 유료 회원이셨던 분" },
                { value: "new", icon: "🌱", label: `신규 멤버 · 연 ${won(RECRUIT.fees[1].amount)}`, desc: "처음 함께하시는 분" },
              ]}
            />
            <p className="-mt-3 text-[0.95rem] text-ink">회비는 지금 내지 않아요. 12월 29일 선정 안내를 받은 분만 입금해요.</p>
          </>
        )}

        {/* 2. 다섯 가지 약속 (각각 필수 동의) */}
        {step === 1 && (
          <>
            <div>
              {heading("미사시의 다섯 가지 약속")}
              <p className="mt-2 text-ink">모두가 편안하고 안전하게 함께 성장하기 위한 약속이에요. 하나씩 읽고 체크해 주세요.</p>
            </div>
            <fieldset id="promises" tabIndex={-1} className="flex flex-col gap-3" aria-describedby={errors.promises ? "promises-error" : undefined}>
              <legend className="sr-only">다섯 가지 약속 동의</legend>
              {PROMISES.map((p, i) => (
                <label key={p.title} className="choice items-start">
                  <input
                    type="checkbox"
                    className="mt-1 h-6 w-6 shrink-0 accent-[#470070]"
                    checked={d.promises[i] ?? false}
                    onChange={(e) => {
                      const next = [...d.promises];
                      next[i] = e.target.checked;
                      set("promises", next);
                    }}
                  />
                  <span className="flex-1">
                    <span className="block">{i + 1}. {p.title}</span>
                    <span className="mt-1 block text-[0.95rem] font-normal text-ink">{p.desc}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <FieldError id="promises-error" msg={errors.promises} />
          </>
        )}

        {/* 3. 챌린지 선택 */}
        {step === 2 && (
          <>
            <div>
              {heading("함께할 챌린지를 골라주세요")}
              <p className="mt-2 text-ink">소속팀은 없어요. 다섯 가지 중 <strong className="text-brand">1개 이상 꼭</strong> 골라주시고, 여러 개를 골라도 돼요.</p>
            </div>
            <ChoiceGroup
              id="challenges"
              legend="챌린지 (1개 이상 필수)"
              multiple
              value={d.challenges}
              onChange={(v) => toggle("challenges", v)}
              error={errors.challenges}
              options={CHALLENGE_OPTIONS}
            />
            <ChoiceGroup
              id="programs"
              legend={<>연금·AI 수업 <span className="text-[0.9rem] font-medium text-ink-soft">(선택)</span></>}
              hint="듣고 싶은 수업이 있으면 골라주세요."
              multiple
              value={d.programs}
              onChange={(v) => toggle("programs", v)}
              options={PROGRAM_OPTIONS}
            />
            <p className="rounded-2xl bg-brand-soft p-4 text-[0.95rem] text-ink">
              📅 매월 30일 <strong>한달리뷰</strong>는 챌린지가 아니에요. 참여하시면 <strong className="text-brand">500포인트</strong>를 드려요.
            </p>
          </>
        )}

        {/* 4. 나의 마음 */}
        {step === 3 && (
          <>
            {heading("미사시와 함께하고 싶은 이유는요?")}
            <TextField
              id="motivation"
              label="가입 이유"
              hint="한두 문장이면 충분해요."
              value={d.motivation}
              onChange={(v) => set("motivation", v)}
              error={errors.motivation}
              placeholder="예) 혼자서는 운동을 일주일도 못 이어갔어요. 함께 기록하며 1년을 꾸준히 해보고 싶어요."
              maxLength={1000}
              multiline
            />
            <ChoiceGroup
              id="coreValue"
              legend="가장 공감하는 가치 하나"
              value={d.coreValue}
              onChange={(v) => set("coreValue", v)}
              error={errors.coreValue}
              options={CORE_VALUE_OPTIONS}
            />
            <TextField id="habitGoal" label="2027년에 만들고 싶은 습관" optional value={d.habitGoal} onChange={(v) => set("habitGoal", v)} error={errors.habitGoal} placeholder="예) 매일 30분 걷기" maxLength={500} />
            <TextField id="pledge" label="나에게 하는 약속" optional value={d.pledge} onChange={(v) => set("pledge", v)} error={errors.pledge} placeholder="예) 바쁜 날에도 한 줄은 기록하기" maxLength={500} />
            <TextField id="suggestion" label="함께 읽고 싶은 책이나 제안" optional value={d.suggestion} onChange={(v) => set("suggestion", v)} error={errors.suggestion} maxLength={500} multiline />
          </>
        )}

        {/* 5. 기본 정보 */}
        {step === 4 && (
          <>
            {heading("기본 정보를 알려주세요")}
            {d.memberType === "returning" && (
              <p className="-mt-3 rounded-2xl bg-brand-soft p-3 text-[0.95rem]">
                기존 활동과 연결할 수 있도록 <strong>2026년에 쓰시던 이름과 연락처</strong>로 적어주세요.
              </p>
            )}
            <TextField id="name" label="실명" value={d.name} onChange={(v) => set("name", v)} error={errors.name} autoComplete="name" placeholder="홍길동" maxLength={30} />
            <TextField id="nickname" label="닉네임" hint="미사시 안에서 불릴 이름이에요." value={d.nickname} onChange={(v) => set("nickname", v)} error={errors.nickname} autoComplete="nickname" placeholder="예) 새벽거인" maxLength={20} />
            <TextField id="phone" label="휴대폰 번호" hint="선정 안내 문자를 보내드리고, 중복 신청을 확인하는 데 사용해요." value={d.phone} onChange={(v) => set("phone", formatPhone(v))} error={errors.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" maxLength={13} />
            <TextField id="payerName" label="입금자명" hint="회비를 입금하실 때 통장에 찍히는 이름이에요. 본인과 다르면 꼭 적어주세요." value={d.payerName} onChange={(v) => set("payerName", v)} error={errors.payerName} placeholder="예) 홍길동" maxLength={30} />
            <TextField id="email" label="이메일" optional value={d.email} onChange={(v) => set("email", v.trim())} error={errors.email} type="email" inputMode="email" autoComplete="email" placeholder="misasi@naver.com" maxLength={100} />
            <TextField id="address" label="주소" optional hint="선물·자료를 보내드릴 때만 사용해요." value={d.address} onChange={(v) => set("address", v)} error={errors.address} autoComplete="street-address" maxLength={200} />
          </>
        )}

        {/* 6. 회비와 동의 */}
        {step === 5 && (
          <>
            {heading("회비와 동의를 확인해 주세요")}
            <section className="rounded-3xl bg-brand p-5 text-white">
              <p className="text-[1rem] font-bold text-white/85">나의 연 회비</p>
              <p className="mt-1 text-[1.6rem] font-black">{fee ? won(fee) : "-"}</p>
              <p className="text-[0.95rem]">{d.memberType === "returning" ? "기존 멤버" : "신규 멤버"} 기준 · 연 1회 납부</p>
              <p className="mt-3 text-[1rem] font-bold">선정 안내(12/29)를 받은 뒤, 12월 31일까지 입금해 주세요.</p>
              <div className="mt-4">
                <AccountBox dark />
              </div>
            </section>
            <p className="text-[0.95rem] text-ink">
              회비는 미사시가 지속 가능하게 운영되고 함께 성장할 환경을 만드는 데 쓰여요.
            </p>
            <section className="rounded-2xl border border-brand-line p-4 text-[0.95rem]">
              <h2 className="h3">환불 규정</h2>
              <p className="mt-1 text-ink">{PENDING}</p>
            </section>
            <Check id="agreeFee" checked={d.agreeFee} onChange={(v) => set("agreeFee", v)} error={errors.agreeFee}>
              [필수] 회비와 선정 후 입금 방법을 확인했어요
            </Check>

            <section className="rounded-2xl border border-brand-line p-4 text-[0.95rem]">
              <h2 className="h3">개인정보 수집·이용 안내</h2>
              <dl className="mt-2 flex flex-col gap-1 text-ink">
                <div><dt className="inline font-bold">수집 항목: </dt><dd className="inline">실명, 닉네임, 휴대폰 번호, 입금자명, 이메일·주소(적은 경우), 신청서 답변</dd></div>
                <div><dt className="inline font-bold">이용 목적: </dt><dd className="inline">신청 심사, 입금 확인, 회원 관리, 프로그램 운영과 안내 연락</dd></div>
                <div><dt className="inline font-bold">보유 기간: </dt><dd className="inline">{settings?.privacyRetention || PENDING}</dd></div>
              </dl>
              <p className="mt-2 text-ink">동의하지 않으실 수 있지만, 이 경우 신청이 어려워요. <Link href="/privacy" className="font-bold text-brand underline" target="_blank">자세히 보기</Link></p>
            </section>
            <Check id="agreePrivacy" checked={d.agreePrivacy} onChange={(v) => set("agreePrivacy", v)} error={errors.agreePrivacy}>
              [필수] 개인정보 수집·이용에 동의해요
            </Check>

            <p className="-mb-3 text-[0.95rem] text-ink">아래는 선택이에요. 동의하지 않아도 불이익이 없어요.</p>
            <Check id="agreeSns" checked={d.agreeSns} onChange={(v) => set("agreeSns", v)}>
              [선택] 활동 사진·영상을 미사시 SNS에 공개해도 괜찮아요
            </Check>
            <Check id="agreeEvent" checked={d.agreeEvent} onChange={(v) => set("agreeEvent", v)}>
              [선택] 이벤트 안내에 제 정보를 활용해도 괜찮아요
            </Check>
          </>
        )}

        {/* 7. 최종 확인 */}
        {step === 6 && (
          <>
            {heading("마지막으로 확인해 주세요")}
            <section className="card" aria-label="입력 내용 요약">
              <dl className="flex flex-col gap-4 text-[1rem]">
                {(
                  [
                    ["신청 유형 · 회비", `${d.memberType === "returning" ? "기존 멤버" : "신규 멤버"} · ${fee ? won(fee) : "-"}`, 0],
                    ["챌린지", optLabels(CHALLENGE_OPTIONS, d.challenges), 2],
                    ["연금·AI 수업", optLabels(PROGRAM_OPTIONS, d.programs), 2],
                    ["가장 공감하는 가치", d.coreValue ? optLabel(CORE_VALUE_OPTIONS, d.coreValue) : "-", 3],
                    ["이름 · 닉네임", `${d.name} · ${d.nickname}`, 4],
                    ["휴대폰 번호", d.phone, 4],
                    ["입금자명", d.payerName, 4],
                    ["이메일", d.email || "-", 4],
                  ] as [string, string, number][]
                ).map(([k, v, s]) => (
                  <div key={k} className="border-b border-brand-line pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="font-bold text-ink-soft">{k}</dt>
                      <button type="button" className="min-h-[44px] shrink-0 rounded-lg px-3 text-[0.95rem] font-bold text-brand underline" onClick={() => go(s)}>
                        고치기
                      </button>
                    </div>
                    <dd className="text-[1.05rem] font-bold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <p className="rounded-2xl bg-brand-soft p-4 text-[0.95rem] text-ink">
              아직 입금하지 마세요. <strong>12월 29일</strong>에 선정 결과를 문자로 알려드리고, 선정된 분만 <strong>12월 31일까지</strong> 입금하시면 돼요.
            </p>
            {!live && (
              <p className="rounded-2xl bg-[#fff7e6] p-3 text-[0.95rem] text-[#7a4b00]">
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
            {step < last ? "다음 →" : sending ? "보내는 중…" : "신청서 보내기"}
          </button>
        </div>
      </form>
    </div>
  );
}
