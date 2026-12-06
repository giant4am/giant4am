// 5대 성장연구소 기본 정보 (PRD 5장 기준)
export type LabId = "health" | "finance" | "ai" | "relation" | "record";

export type Lab = {
  id: LabId;
  name: string;
  emoji: string;
  short: string;
  keywords: string[];
  forWhom: string;
  examples: string[];
};

export const LABS: Lab[] = [
  {
    id: "health",
    name: "건강연구소",
    emoji: "💪",
    short: "몸과 활력을 매일 조금씩 돌보는 곳",
    keywords: ["몸", "활력", "운동", "영양", "건강 독서", "생활습관"],
    forWhom: "체력이 떨어졌다고 느끼거나, 운동·식습관을 꾸준히 이어가고 싶은 분",
    examples: ["걷기·스트레칭 실천 인증", "식단 기록", "건강 도서 함께 읽기", "수면·생활습관 점검"],
  },
  {
    id: "finance",
    name: "경제·연금연구소",
    emoji: "💰",
    short: "연금과 노후 준비를 내 언어로 이해하는 곳",
    keywords: ["연금", "자산", "ISA", "노후 준비", "생활경제"],
    forWhom: "내 연금과 노후 자금이 어떻게 되는지 막막하고, 차근차근 정리하고 싶은 분",
    examples: ["내 연금 조회해 보기", "가계부·생활비 점검", "ISA·연금 공부 모임", "노후 준비 계획 세우기"],
  },
  {
    id: "ai",
    name: "AI연구소",
    emoji: "🤖",
    short: "AI와 디지털 도구를 생활에 써먹는 곳",
    keywords: ["디지털", "자동화", "이미지", "영상", "문서", "생활 활용"],
    forWhom: "스마트폰·AI를 더 잘 쓰고 싶지만 어디서부터 시작할지 모르는 분",
    examples: ["AI로 글·문서 정리하기", "사진·이미지 만들기", "짧은 영상 만들기", "반복 업무 자동화해 보기"],
  },
  {
    id: "relation",
    name: "관계연구소",
    emoji: "🤝",
    short: "나를 이해하고 사람과 따뜻하게 연결되는 곳",
    keywords: ["마음 공부", "자기 이해", "소통", "연결", "비폭력대화"],
    forWhom: "가족·주변 사람과의 대화가 어렵거나, 내 마음을 더 잘 알고 싶은 분",
    examples: ["감정 일기 쓰기", "비폭력대화 연습", "마음 공부 독서", "서로 응원하는 대화 모임"],
  },
  {
    id: "record",
    name: "기록·창작연구소",
    emoji: "✍️",
    short: "하루를 기록하고 나만의 글과 작품을 만드는 곳",
    keywords: ["한달기록", "필사", "글쓰기", "출간", "콘텐츠", "자유창작"],
    forWhom: "기록하는 습관을 만들고, 언젠가 내 이야기를 글이나 책으로 남기고 싶은 분",
    examples: ["한달기록 쓰기", "매일 필사", "에세이 쓰기", "SNS 콘텐츠·출간 도전"],
  },
];

export const LAB_MAP: Record<LabId, Lab> = Object.fromEntries(
  LABS.map((l) => [l.id, l]),
) as Record<LabId, Lab>;

export function isLabId(v: unknown): v is LabId {
  return typeof v === "string" && v in LAB_MAP;
}

// 연구소 공통 운영 원칙 (PRD 5장)
export const LAB_PRINCIPLES = [
  "정식 멤버는 1인 1연구소에 꼭 소속돼요.",
  "다른 연구소 활동에도 자유롭게 참여할 수 있어요.",
  "소속 팀에서 나의 성장 목표와 역할을 정해요.",
  "세부 활동은 멤버들이 함께 자율적으로 설계해요.",
  "3개월에 한 번 중간 점검을 해요.",
  "6개월이 되면 성장 결과를 함께 나눠요.",
  "결과물은 각자의 수준과 목표에 맞게 정해요.",
  "Zoom 참여가 어려우면 글(서면)로 참여해도 인정돼요.",
];
