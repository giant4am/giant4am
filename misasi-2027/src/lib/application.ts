// 2027 멤버십 신청서 타입과 검증 규칙 (화면·서버 공용)
// 기준: Master.md 신청 화면 7단계 + 2026-12-19 사용자 결정
//  - 소속팀 없음. 다섯 가지 챌린지 중 1개 이상 필수(복수 가능), 연금·AI도 선택 가능
import { CHALLENGES, PROMISES, RECRUIT } from "@/data/recruit";

export const COHORT_YEAR = 2027;

export type MemberType = "new" | "returning";

export type ApplicationStatus =
  | "received" // 접수
  | "selected" // 선정 (입금 대기)
  | "not_selected" // 미선정
  | "paid" // 입금 확인
  | "registered" // 등록 완료
  | "on_hold" // 보류
  | "cancelled"; // 취소

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  received: "접수",
  selected: "선정 · 입금 대기",
  not_selected: "미선정",
  paid: "입금 확인",
  registered: "등록 완료",
  on_hold: "보류",
  cancelled: "취소",
};

export const STATUS_ORDER: ApplicationStatus[] = [
  "received",
  "selected",
  "paid",
  "registered",
  "not_selected",
  "on_hold",
  "cancelled",
];

export const CHALLENGE_OPTIONS = CHALLENGES.map((c) => ({ value: c.id as string, label: c.name, icon: c.emoji, desc: c.desc }));

export const PROGRAM_OPTIONS = [
  { value: "pension", label: "연금 수업", icon: "💰", desc: "주말 격주 · 멤버십 포함" },
  { value: "ai", label: "AI 수업", icon: "🤖", desc: "주말 격주 · 멤버십 포함" },
];

export const CORE_VALUE_OPTIONS = [
  { value: "practice", label: "꾸준한 실천" },
  { value: "connection", label: "따뜻한 연결" },
  { value: "growth", label: "나다운 성장" },
  { value: "sharing", label: "나눔" },
];

export const PROMISE_COUNT = PROMISES.length;

export function feeFor(t: MemberType | ""): number | null {
  if (t === "returning") return RECRUIT.fees[0].amount;
  if (t === "new") return RECRUIT.fees[1].amount;
  return null;
}

/** 신청서 입력값 (임시저장 대상) */
export type ApplicationDraft = {
  memberType: MemberType | "";
  promises: boolean[]; // 다섯 가지 약속 각각 동의
  challenges: string[];
  programs: string[];
  motivation: string;
  coreValue: string;
  habitGoal: string;
  pledge: string;
  suggestion: string;
  name: string;
  nickname: string;
  phone: string;
  payerName: string;
  email: string;
  address: string;
  agreeFee: boolean;
  agreePrivacy: boolean;
  agreeSns: boolean;
  agreeEvent: boolean;
};

export const EMPTY_DRAFT: ApplicationDraft = {
  memberType: "",
  promises: Array(PROMISE_COUNT).fill(false),
  challenges: [],
  programs: [],
  motivation: "",
  coreValue: "",
  habitGoal: "",
  pledge: "",
  suggestion: "",
  name: "",
  nickname: "",
  phone: "",
  payerName: "",
  email: "",
  address: "",
  agreeFee: false,
  agreePrivacy: false,
  agreeSns: false,
  agreeEvent: false,
};

/** 저장된 신청 1건 */
export type ApplicationRecord = Omit<ApplicationDraft, "memberType" | "promises"> & {
  id: string;
  receiptNo: string;
  cohortYear: number;
  memberType: MemberType;
  agreePromises: boolean;
  feeKrw: number;
  phoneNormalized: string;
  status: ApplicationStatus;
  adminMemo: string;
  isTest: boolean;
  consentAt: string;
  consentVersion: string;
  createdAt: string;
  updatedAt: string;
};

export const CONSENT_VERSION = "2027-draft-2";

export function normalizePhone(v: string): string {
  return v.replace(/[^0-9]/g, "");
}

export function formatPhone(v: string): string {
  const d = normalizePhone(v).slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
}

export type FieldErrors = Partial<Record<keyof ApplicationDraft, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 단계 번호: 0 신청 유형 · 1 약속 · 2 챌린지 · 3 나의 마음 · 4 기본 정보 · 5 회비·동의 · 6 최종 확인
export const STEP_NAMES = ["신청 유형", "미사시의 약속", "챌린지 선택", "나의 마음", "기본 정보", "회비와 동의", "최종 확인"];

/** 단계별 검증. step 생략 시 전체 검증 */
export function validateDraft(d: ApplicationDraft, step?: number): FieldErrors {
  const e: FieldErrors = {};
  const all = step === undefined;
  if (all || step === 0) {
    if (d.memberType !== "new" && d.memberType !== "returning")
      e.memberType = "기존 멤버인지, 신규 멤버인지 골라주세요.";
  }
  if (all || step === 1) {
    if (d.promises.length !== PROMISE_COUNT || d.promises.some((p) => !p))
      e.promises = "다섯 가지 약속 모두에 동의해 주셔야 신청할 수 있어요.";
  }
  if (all || step === 2) {
    if (d.challenges.length === 0) e.challenges = "챌린지를 1개 이상 골라주세요.";
  }
  if (all || step === 3) {
    if (d.motivation.trim().length < 5) e.motivation = "가입 이유를 한두 문장으로 적어주세요.";
    else if (d.motivation.length > 1000) e.motivation = "1000글자 안으로 적어주세요.";
    if (!CORE_VALUE_OPTIONS.some((o) => o.value === d.coreValue)) e.coreValue = "가장 공감하는 가치를 하나 골라주세요.";
    if (d.habitGoal.length > 500) e.habitGoal = "500글자 안으로 적어주세요.";
    if (d.pledge.length > 500) e.pledge = "500글자 안으로 적어주세요.";
    if (d.suggestion.length > 500) e.suggestion = "500글자 안으로 적어주세요.";
  }
  if (all || step === 4) {
    if (d.name.trim().length < 2) e.name = "실명을 2글자 이상 적어주세요.";
    else if (d.name.trim().length > 30) e.name = "이름이 너무 길어요. 30글자 안으로 적어주세요.";
    if (d.nickname.trim().length < 1) e.nickname = "미사시에서 불릴 닉네임을 적어주세요.";
    else if (d.nickname.trim().length > 20) e.nickname = "닉네임은 20글자 안으로 적어주세요.";
    if (!/^01[0-9]{8,9}$/.test(normalizePhone(d.phone))) e.phone = "휴대폰 번호를 다시 확인해 주세요. (예: 010-1234-5678)";
    if (d.payerName.trim().length < 2) e.payerName = "입금하실 분의 이름을 적어주세요.";
    if (d.email.trim() && !EMAIL_RE.test(d.email.trim())) e.email = "이메일 주소를 다시 확인해 주세요. (예: misasi@naver.com)";
    if (d.address.length > 200) e.address = "200글자 안으로 적어주세요.";
  }
  if (all || step === 5) {
    if (!d.agreeFee) e.agreeFee = "회비와 입금 방법을 확인했다고 체크해 주세요.";
    if (!d.agreePrivacy) e.agreePrivacy = "개인정보 수집·이용에 동의해 주셔야 신청할 수 있어요.";
  }
  return e;
}

/** 서버에서 받은 임의 JSON을 안전한 Draft로 정리 */
export function sanitizeDraft(raw: unknown): ApplicationDraft {
  const r = (raw ?? {}) as Record<string, unknown>;
  const s = (v: unknown, max = 1000) => (typeof v === "string" ? v.slice(0, max) : "");
  const pick = (v: unknown, opts: { value: string }[]) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && opts.some((o) => o.value === x)))] : [];
  const promises = Array.isArray(r.promises) ? r.promises.slice(0, PROMISE_COUNT).map((p) => p === true) : [];
  while (promises.length < PROMISE_COUNT) promises.push(false);
  return {
    memberType: r.memberType === "new" || r.memberType === "returning" ? r.memberType : "",
    promises,
    challenges: pick(r.challenges, CHALLENGE_OPTIONS),
    programs: pick(r.programs, PROGRAM_OPTIONS),
    motivation: s(r.motivation, 1000).trim(),
    coreValue: CORE_VALUE_OPTIONS.some((o) => o.value === r.coreValue) ? (r.coreValue as string) : "",
    habitGoal: s(r.habitGoal, 500).trim(),
    pledge: s(r.pledge, 500).trim(),
    suggestion: s(r.suggestion, 500).trim(),
    name: s(r.name, 30).trim(),
    nickname: s(r.nickname, 20).trim(),
    phone: s(r.phone, 20).trim(),
    payerName: s(r.payerName, 30).trim(),
    email: s(r.email, 100).trim(),
    address: s(r.address, 200).trim(),
    agreeFee: r.agreeFee === true,
    agreePrivacy: r.agreePrivacy === true,
    agreeSns: r.agreeSns === true,
    agreeEvent: r.agreeEvent === true,
  };
}

export const optLabel = (opts: { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label ?? v;
export const optLabels = (opts: { value: string; label: string }[], vs: string[]) =>
  vs.length ? vs.map((v) => optLabel(opts, v)).join(", ") : "-";

export const DRAFT_STORAGE_KEY = "misasi.apply.draft.v2";
export const SUBMITTED_STORAGE_KEY = "misasi.apply.submitted.v1";
