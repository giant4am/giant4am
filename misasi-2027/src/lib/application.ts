// 2027 멤버십 신청서 타입과 검증 규칙 (화면·서버 공용)
import { isLabId, type LabId } from "@/data/labs";
import type { DiagnosisResult } from "@/data/diagnosis";

export const COHORT_YEAR = 2027;

export type MemberType = "new" | "returning";

export type ApplicationStatus =
  | "received" // 접수
  | "reviewing" // 검토
  | "approved" // 승인
  | "paid" // 결제 확인
  | "registered" // 등록 완료
  | "on_hold" // 보류
  | "cancelled"; // 취소

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  received: "접수",
  reviewing: "검토 중",
  approved: "승인",
  paid: "결제 확인",
  registered: "등록 완료",
  on_hold: "보류",
  cancelled: "취소",
};

export const STATUS_ORDER: ApplicationStatus[] = [
  "received",
  "reviewing",
  "approved",
  "paid",
  "registered",
  "on_hold",
  "cancelled",
];

export const TIME_OPTIONS = [
  { value: "dawn", label: "새벽 (5~7시)" },
  { value: "morning", label: "오전" },
  { value: "afternoon", label: "오후" },
  { value: "evening", label: "저녁·밤" },
  { value: "weekend", label: "주말" },
];

export const PARTICIPATION_OPTIONS = [
  { value: "zoom", label: "Zoom 모임 위주로 참여" },
  { value: "mixed", label: "Zoom과 글(서면)을 섞어서" },
  { value: "written", label: "글(서면) 위주로 참여" },
];

export const ROLE_OPTIONS = [
  { value: "leader", label: "팀 리더 역할을 해보고 싶어요" },
  { value: "supporter", label: "기록·안내·응원 같은 도움 역할이 좋아요" },
  { value: "member", label: "지금은 참여에 집중할게요" },
];

/** 신청서 입력값 (임시저장 대상) */
export type ApplicationDraft = {
  memberType: MemberType | "";
  name: string;
  nickname: string;
  phone: string;
  email: string;
  motivation: string;
  labFirst: LabId | "";
  labSecond: LabId | "";
  interests: string;
  freeActivities: string;
  availableTimes: string[];
  participation: string;
  role: string;
  agreePrinciples: boolean;
  agreePrivacy: boolean;
};

export const EMPTY_DRAFT: ApplicationDraft = {
  memberType: "",
  name: "",
  nickname: "",
  phone: "",
  email: "",
  motivation: "",
  labFirst: "",
  labSecond: "",
  interests: "",
  freeActivities: "",
  availableTimes: [],
  participation: "",
  role: "",
  agreePrinciples: false,
  agreePrivacy: false,
};

/** 저장된 신청 1건 */
export type ApplicationRecord = Omit<ApplicationDraft, "memberType" | "labFirst" | "labSecond"> & {
  id: string;
  receiptNo: string;
  cohortYear: number;
  memberType: MemberType;
  labFirst: LabId;
  labSecond: LabId | "";
  phoneNormalized: string;
  diagnosis: DiagnosisResult | null;
  status: ApplicationStatus;
  adminMemo: string;
  isTest: boolean;
  privacyConsentAt: string;
  principlesConsentAt: string;
  consentVersion: string;
  createdAt: string;
  updatedAt: string;
};

export const CONSENT_VERSION = "2027-draft-1";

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

/** 단계별 검증. step 생략 시 전체 검증 */
export function validateDraft(d: ApplicationDraft, step?: number): FieldErrors {
  const e: FieldErrors = {};
  const all = step === undefined;
  if (all || step === 0) {
    if (d.memberType !== "new" && d.memberType !== "returning")
      e.memberType = "신규 멤버인지, 기존 멤버인지 골라주세요.";
  }
  if (all || step === 1) {
    if (d.name.trim().length < 2) e.name = "이름을 2글자 이상 적어주세요.";
    else if (d.name.trim().length > 30) e.name = "이름이 너무 길어요. 30글자 안으로 적어주세요.";
    if (d.nickname.trim().length < 1) e.nickname = "미사시에서 불릴 닉네임을 적어주세요.";
    else if (d.nickname.trim().length > 20) e.nickname = "닉네임은 20글자 안으로 적어주세요.";
    const p = normalizePhone(d.phone);
    if (!/^01[0-9]{8,9}$/.test(p)) e.phone = "휴대폰 번호를 다시 확인해 주세요. (예: 010-1234-5678)";
    if (!EMAIL_RE.test(d.email.trim())) e.email = "이메일 주소를 다시 확인해 주세요. (예: misasi@naver.com)";
  }
  if (all || step === 2) {
    if (d.motivation.trim().length < 5) e.motivation = "가입 동기를 한두 문장으로 적어주세요.";
    else if (d.motivation.length > 1000) e.motivation = "1000글자 안으로 적어주세요.";
  }
  if (all || step === 3) {
    if (!isLabId(d.labFirst)) e.labFirst = "1순위 연구소를 골라주세요.";
    if (d.labSecond && !isLabId(d.labSecond)) e.labSecond = "2순위 연구소를 다시 골라주세요.";
    if (d.labSecond && d.labSecond === d.labFirst) e.labSecond = "1순위와 다른 연구소를 골라주세요.";
    if (d.interests.length > 500) e.interests = "500글자 안으로 적어주세요.";
    if (d.freeActivities.length > 500) e.freeActivities = "500글자 안으로 적어주세요.";
  }
  if (all || step === 4) {
    if (d.availableTimes.length === 0) e.availableTimes = "활동 가능한 시간을 하나 이상 골라주세요.";
    if (!PARTICIPATION_OPTIONS.some((o) => o.value === d.participation))
      e.participation = "참여 방식을 골라주세요.";
    if (!ROLE_OPTIONS.some((o) => o.value === d.role)) e.role = "역할 희망 여부를 골라주세요.";
  }
  if (all || step === 5) {
    if (!d.agreePrinciples) e.agreePrinciples = "운영 원칙에 동의해 주셔야 신청할 수 있어요.";
    if (!d.agreePrivacy) e.agreePrivacy = "개인정보 수집·이용에 동의해 주셔야 신청할 수 있어요.";
  }
  return e;
}

/** 서버에서 받은 임의 JSON을 안전한 Draft로 정리 */
export function sanitizeDraft(raw: unknown): ApplicationDraft {
  const r = (raw ?? {}) as Record<string, unknown>;
  const s = (v: unknown, max = 1000) => (typeof v === "string" ? v.slice(0, max) : "");
  const times = Array.isArray(r.availableTimes)
    ? r.availableTimes.filter((t): t is string => TIME_OPTIONS.some((o) => o.value === t))
    : [];
  return {
    memberType: r.memberType === "new" || r.memberType === "returning" ? r.memberType : "",
    name: s(r.name, 30).trim(),
    nickname: s(r.nickname, 20).trim(),
    phone: s(r.phone, 20).trim(),
    email: s(r.email, 100).trim(),
    motivation: s(r.motivation, 1000).trim(),
    labFirst: isLabId(r.labFirst) ? r.labFirst : "",
    labSecond: isLabId(r.labSecond) ? r.labSecond : "",
    interests: s(r.interests, 500).trim(),
    freeActivities: s(r.freeActivities, 500).trim(),
    availableTimes: [...new Set(times)],
    participation: s(r.participation, 20),
    role: s(r.role, 20),
    agreePrinciples: r.agreePrinciples === true,
    agreePrivacy: r.agreePrivacy === true,
  };
}

export const DRAFT_STORAGE_KEY = "misasi.apply.draft.v1";
export const SUBMITTED_STORAGE_KEY = "misasi.apply.submitted.v1";
