// 활동 성향 진단 (PRD 6장)
// ※ 검증된 심리검사가 아니라 활동 선택을 돕는 참고 자료입니다.
import { LABS, type LabId } from "./labs";

export type Option = {
  value: string;
  label: string;
  icon?: string;
  labs?: Partial<Record<LabId, number>>; // 연구소 점수 가중치
};

export type Question = {
  id: string;
  category: string; // 무엇을 알아보는 질문인지
  title: string;
  help?: string;
  multi?: number; // 복수 선택 시 최대 개수
  options: Option[];
};

export const QUESTIONS: Question[] = [
  {
    id: "interest",
    category: "관심 분야",
    title: "요즘 가장 관심 가는 주제를 골라주세요.",
    help: "최대 2개까지 고를 수 있어요.",
    multi: 2,
    options: [
      { value: "health", icon: "💪", label: "건강·운동·식습관", labs: { health: 3 } },
      { value: "finance", icon: "💰", label: "연금·노후 자금·생활경제", labs: { finance: 3 } },
      { value: "ai", icon: "🤖", label: "AI·스마트폰·디지털 활용", labs: { ai: 3 } },
      { value: "relation", icon: "🤝", label: "마음·대화·인간관계", labs: { relation: 3 } },
      { value: "record", icon: "✍️", label: "기록·글쓰기·창작", labs: { record: 3 } },
    ],
  },
  {
    id: "change",
    category: "바라는 변화",
    title: "1년 뒤, 가장 달라져 있고 싶은 모습은?",
    options: [
      { value: "body", icon: "🌿", label: "몸이 가볍고 활력이 넘치는 나", labs: { health: 2 } },
      { value: "money", icon: "📊", label: "노후 준비가 정리되어 마음이 든든한 나", labs: { finance: 2 } },
      { value: "digital", icon: "📱", label: "AI로 일과 생활을 척척 해내는 나", labs: { ai: 2 } },
      { value: "heart", icon: "💜", label: "내 마음을 알고 관계가 편안해진 나", labs: { relation: 2 } },
      { value: "write", icon: "📖", label: "꾸준히 기록하고 내 글이 쌓인 나", labs: { record: 2 } },
    ],
  },
  {
    id: "learning",
    category: "학습 성향",
    title: "새로운 것을 배울 때 나에게 가장 잘 맞는 방법은?",
    options: [
      { value: "read", icon: "📚", label: "혼자 읽고 정리하면서", labs: { record: 1, finance: 1 } },
      { value: "talk", icon: "💬", label: "사람들과 이야기 나누면서", labs: { relation: 1 } },
      { value: "do", icon: "🛠️", label: "직접 따라 해 보면서", labs: { ai: 1, health: 1 } },
      { value: "watch", icon: "🎬", label: "영상을 보면서 천천히", labs: {} },
    ],
  },
  {
    id: "community",
    category: "공동체 활동 성향",
    title: "모임에서 나는 주로 어떤 편인가요?",
    options: [
      { value: "quiet", icon: "🌙", label: "조용히 듣고 내 속도로 참여해요" },
      { value: "sometimes", icon: "🙋", label: "가끔 의견을 나누는 편이에요" },
      { value: "active", icon: "🔥", label: "먼저 말 걸고 분위기를 이끄는 편이에요" },
    ],
  },
  {
    id: "zoom",
    category: "Zoom 참여",
    title: "온라인 화상모임(Zoom)에 참여할 수 있나요?",
    help: "어려워도 괜찮아요. 글(서면)로 참여하는 방법도 있어요.",
    options: [
      { value: "yes", icon: "🎥", label: "네, 자주 참여할 수 있어요" },
      { value: "sometimes", icon: "🗓️", label: "가끔은 참여할 수 있어요" },
      { value: "no", icon: "📝", label: "어려워요. 글로 참여하고 싶어요" },
    ],
  },
  {
    id: "time",
    category: "활동 가능 시간",
    title: "주로 활동할 수 있는 시간대는?",
    help: "해당하는 시간을 모두 골라주세요.",
    multi: 5,
    options: [
      { value: "dawn", icon: "🌅", label: "새벽 (5~7시)" },
      { value: "morning", icon: "☀️", label: "오전" },
      { value: "afternoon", icon: "🌤️", label: "오후" },
      { value: "evening", icon: "🌆", label: "저녁·밤" },
      { value: "weekend", icon: "🗓️", label: "주말" },
    ],
  },
  {
    id: "practice",
    category: "실천 성향",
    title: "나는 어떻게 실천할 때 오래 가나요?",
    options: [
      { value: "daily", icon: "🌱", label: "매일 10분이라도 조금씩" },
      { value: "weekly", icon: "📅", label: "일주일에 몇 번 몰아서" },
      { value: "deadline", icon: "⏰", label: "마감이나 약속이 있어야" },
      { value: "unsure", icon: "🤔", label: "아직 잘 모르겠어요" },
    ],
  },
  {
    id: "role",
    category: "역할 희망",
    title: "연구소에서 맡아보고 싶은 역할이 있나요?",
    options: [
      { value: "leader", icon: "⭐", label: "팀을 이끄는 리더 역할" },
      { value: "supporter", icon: "🧡", label: "기록·안내·응원 같은 도움 역할" },
      { value: "member", icon: "🌼", label: "지금은 참여에 집중하고 싶어요" },
    ],
  },
  {
    id: "value",
    category: "공동체 가치 공감",
    title: "미사시는 ‘기록·실천·연결·성장’과 서로에 대한 존중을 중요하게 생각해요. 어떻게 느끼시나요?",
    options: [
      { value: "strong", icon: "💜", label: "정말 공감해요. 함께하고 싶어요" },
      { value: "yes", icon: "🙂", label: "공감해요" },
      { value: "unsure", icon: "🤍", label: "아직 잘 모르겠어요. 알아가고 싶어요" },
    ],
  },
];

export type Answers = Record<string, string[]>;

export type DiagnosisResult = {
  version: 1;
  createdAt: string;
  answers: Answers;
  scores: Record<LabId, number>;
  primary: LabId;
  secondary: LabId;
  participation: "zoom" | "mixed" | "written";
};

export function computeResult(answers: Answers): DiagnosisResult {
  const scores = Object.fromEntries(LABS.map((l) => [l.id, 0])) as Record<LabId, number>;
  for (const q of QUESTIONS) {
    const picked = answers[q.id] ?? [];
    for (const v of picked) {
      const opt = q.options.find((o) => o.value === v);
      if (!opt?.labs) continue;
      for (const [lab, w] of Object.entries(opt.labs)) scores[lab as LabId] += w ?? 0;
    }
  }
  // 동점일 때는 '바라는 변화' 답변 → 연구소 기본 순서로 정렬
  const changeLab = QUESTIONS[1].options.find((o) => o.value === answers.change?.[0])?.labs;
  const changeId = changeLab ? (Object.keys(changeLab)[0] as LabId) : undefined;
  const order = LABS.map((l) => l.id);
  const ranked = [...order].sort((a, b) => {
    if (scores[b] !== scores[a]) return scores[b] - scores[a];
    if (a === changeId) return -1;
    if (b === changeId) return 1;
    return order.indexOf(a) - order.indexOf(b);
  });
  const zoom = answers.zoom?.[0];
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    answers,
    scores,
    primary: ranked[0],
    secondary: ranked[1],
    participation: zoom === "yes" ? "zoom" : zoom === "no" ? "written" : "mixed",
  };
}

export const PARTICIPATION_TEXT: Record<DiagnosisResult["participation"], { title: string; desc: string }> = {
  zoom: {
    title: "Zoom 모임 + 실천 인증",
    desc: "정기 Zoom 모임에서 얼굴 보며 나누고, 평소에는 실천 인증으로 이어가요.",
  },
  mixed: {
    title: "가능한 날은 Zoom, 나머지는 글로",
    desc: "시간이 맞는 날은 Zoom에, 어려운 날은 글(서면)로 참여해도 똑같이 인정돼요.",
  },
  written: {
    title: "글(서면) 중심 참여",
    desc: "Zoom 없이도 괜찮아요. 기록과 글로 참여하는 방법을 안내해 드려요.",
  },
};

export function getLabel(qid: string, value: string): string {
  const q = QUESTIONS.find((x) => x.id === qid);
  return q?.options.find((o) => o.value === value)?.label ?? value;
}

export const DIAGNOSIS_STORAGE_KEY = "misasi.diagnosis.v1";
