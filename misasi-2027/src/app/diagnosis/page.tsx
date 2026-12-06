import type { Metadata } from "next";
import { DiagnosisFlow } from "./DiagnosisFlow";

export const metadata: Metadata = {
  title: "나에게 맞는 활동 찾기",
  description: "9개의 질문으로 나에게 맞는 미사시 연구소와 활동, 참여 방식을 추천받아 보세요.",
};

export default function DiagnosisPage() {
  return <DiagnosisFlow />;
}
