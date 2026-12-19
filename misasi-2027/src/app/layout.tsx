import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { TestModeBanner } from "@/components/TestModeBanner";

export const metadata: Metadata = {
  metadataBase: new URL("https://misasi.kr"),
  title: {
    default: "미사시 MISASI · 미래를 사는 시간",
    template: "%s · 미사시",
  },
  description:
    "40~60대 여성이 함께 기록하고 실천하며 성장하는 커뮤니티, 미사시. 좋은 습관으로 단단해지는 나. 독서·운동·기록·배움을 매일 함께 실천해요.",
  openGraph: {
    title: "미사시 MISASI · 미래를 사는 시간",
    description: "좋은 습관으로 단단해지는 나, 40~60대 여성 성장 커뮤니티",
    url: "https://misasi.kr",
    siteName: "미사시",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#470070",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-brand focus:px-4 focus:py-3 focus:text-white"
        >
          본문 바로가기
        </a>
        <TestModeBanner />
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
