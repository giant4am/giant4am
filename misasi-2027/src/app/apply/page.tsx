import type { Metadata } from "next";
import { ApplyFlow } from "./ApplyFlow";

export const metadata: Metadata = {
  title: "2027 멤버십 신청",
  description: "미사시 2027 멤버십 신청서. 신규 멤버와 기존 멤버 재등록 모두 이곳에서 신청할 수 있어요.",
};

export default function ApplyPage() {
  return <ApplyFlow />;
}
