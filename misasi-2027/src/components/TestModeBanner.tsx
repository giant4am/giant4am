import { isLiveMode } from "@/lib/env";

export function TestModeBanner() {
  if (isLiveMode()) return null;
  return (
    <div role="note" className="bg-[#fff7e6] text-[#7a4b00]">
      <p className="container-m py-2 text-center text-[0.85rem] font-semibold">
        🛠️ 지금은 테스트 중인 화면이에요. 실제 개인정보는 입력하지 말아 주세요.
      </p>
    </div>
  );
}
