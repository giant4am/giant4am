"use client";

import { useState } from "react";
import { RECRUIT } from "@/data/recruit";

/** 입금 계좌 + 복사 버튼 */
export function AccountBox({ dark = false }: { dark?: boolean }) {
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const { name, account, holder } = RECRUIT.bank;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${name} ${account}`);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  return (
    <div className={`rounded-2xl p-4 ${dark ? "bg-white/10" : "border-2 border-brand-line bg-white"}`}>
      <p className="text-[0.95rem] font-bold">입금 계좌</p>
      <p className="mt-1 text-[1rem] font-bold">{name}</p>
      <p className="whitespace-nowrap text-[1.3rem] font-black tracking-wide">{account}</p>
      <p className="text-[0.95rem]">예금주 {holder}</p>
      <button type="button" onClick={copy} className="btn-secondary mt-3 min-h-[48px]">
        계좌번호 복사하기
      </button>
      <p role="status" className="mt-2 text-[0.95rem] font-bold">
        {copied === "ok" ? "✔ 복사했어요. 은행 앱에 붙여넣으세요." : copied === "fail" ? "복사가 안 됐어요. 번호를 길게 눌러 복사해 주세요." : ""}
      </p>
    </div>
  );
}
