import type { Metadata } from "next";
import { Suspense } from "react";
import { CompleteView } from "./CompleteView";

export const metadata: Metadata = { title: "신청 완료", robots: { index: false } };

export default function CompletePage() {
  return (
    <Suspense fallback={<div className="container-m py-16 text-center">불러오는 중…</div>}>
      <CompleteView />
    </Suspense>
  );
}
