import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { koKR } from "@clerk/localizations";
import { Geist } from "next/font/google";
import "./globals.css";

// 공식 한국어 번역에 빠진 문구를 채운다
const localization = {
  ...koKR,
  formFieldInputPlaceholder__signUpPassword: "비밀번호를 만드세요",
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI 뉴스 수집기",
  description: "해외 AI 뉴스를 한국어로 요약해 보여주는 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider localization={localization}>
      <html lang="ko" className={`${geistSans.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900">{children}</body>
      </html>
    </ClerkProvider>
  );
}
