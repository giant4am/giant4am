"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { NAV } from "./nav";

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-line bg-white">
      <div className="container-m flex h-16 items-center justify-between">
        <Link href="/" aria-label="미사시 홈으로" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav aria-label="주 메뉴" className="hidden items-center gap-1 md:flex">
          {NAV.slice(1).map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-xl px-3 py-2 text-[0.9rem] font-semibold hover:bg-brand-soft ${
                pathname.startsWith(n.href) ? "text-brand" : "text-ink-soft"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="flex h-12 min-w-12 items-center gap-1 rounded-xl px-3 text-[0.95rem] font-bold text-brand hover:bg-brand-soft md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden className="text-xl">{open ? "✕" : "☰"}</span>
          {open ? "닫기" : "메뉴"}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="모바일 메뉴"
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-white md:hidden"
        >
          <ul className="container-m flex flex-col gap-2 py-5">
            {NAV.map((n) => {
              const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[60px] items-center gap-3 rounded-2xl px-4 text-[1.05rem] font-bold ${
                      active ? "bg-brand text-white" : "bg-brand-soft text-ink"
                    }`}
                  >
                    <span aria-hidden className="text-xl">{n.icon}</span>
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
