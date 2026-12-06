// 운영자가 관리자 화면에서 정하는 정책 값 (미확정 정책은 비워두면 "확정되면 안내" 로 표시)
export type RecruitStatus = "preparing" | "open" | "closed";

export type SiteSettings = {
  recruitStatus: RecruitStatus;
  recruitPeriod: string; // 모집 기간
  membershipFee: string; // 멤버십 회비
  paymentMethod: string; // 결제 방법
  afterSubmitGuide: string; // 신청 후 절차 안내
  privacyRetention: string; // 개인정보 보유 기간
  contact: string; // 문의처
  updatedAt: string | null;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  recruitStatus: "preparing",
  recruitPeriod: "",
  membershipFee: "",
  paymentMethod: "",
  afterSubmitGuide: "",
  privacyRetention: "",
  contact: "",
  updatedAt: null,
};

export const RECRUIT_STATUS_LABEL: Record<RecruitStatus, string> = {
  preparing: "모집 준비 중",
  open: "모집 중",
  closed: "모집 마감",
};

export const SETTING_FIELDS: {
  key: Exclude<keyof SiteSettings, "recruitStatus" | "updatedAt">;
  label: string;
  placeholder: string;
  multiline?: boolean;
}[] = [
  { key: "recruitPeriod", label: "모집 기간", placeholder: "예) 2026년 12월 15일 ~ 2027년 1월 10일" },
  { key: "membershipFee", label: "멤버십 회비", placeholder: "예) 6개월 ○○원 (확정 후 입력)" },
  { key: "paymentMethod", label: "결제 방법", placeholder: "예) 승인 안내 문자 확인 후 계좌이체" },
  {
    key: "afterSubmitGuide",
    label: "신청 후 절차 안내",
    placeholder: "예) 3일 안에 운영진이 신청서를 확인하고 문자로 연락드려요.",
    multiline: true,
  },
  {
    key: "privacyRetention",
    label: "개인정보 보유 기간",
    placeholder: "예) 멤버십 종료 후 1년까지 보관 후 파기",
  },
  { key: "contact", label: "문의처", placeholder: "예) 카카오톡 채널 '미사시'" },
];

export const PENDING_TEXT = "확정되면 안내해 드릴게요";

export function sanitizeSettings(raw: unknown, prev: SiteSettings): SiteSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const next: SiteSettings = { ...prev };
  if (r.recruitStatus === "preparing" || r.recruitStatus === "open" || r.recruitStatus === "closed")
    next.recruitStatus = r.recruitStatus;
  for (const f of SETTING_FIELDS) {
    if (typeof r[f.key] === "string") next[f.key] = (r[f.key] as string).slice(0, 1000).trim();
  }
  next.updatedAt = new Date().toISOString();
  return next;
}
