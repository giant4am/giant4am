import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-brand-line bg-brand-soft">
      <div className="container-m flex flex-col gap-4 py-10 text-[0.9rem] text-ink-soft">
        <Logo />
        <p className="font-semibold text-brand">미래를 사는 시간 · 기록하고, 실천하고, 연결되고, 성장하는 커뮤니티</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li><Link className="underline underline-offset-4" href="/about">미사시 소개</Link></li>
          <li><Link className="underline underline-offset-4" href="/labs">5대 연구소</Link></li>
          <li><Link className="underline underline-offset-4 font-bold" href="/privacy">개인정보 처리방침</Link></li>
          <li><Link className="underline underline-offset-4" href="/admin">운영진</Link></li>
        </ul>
        <p className="text-[0.8rem]">© 2026 MISASI · misasi.kr</p>
      </div>
    </footer>
  );
}
