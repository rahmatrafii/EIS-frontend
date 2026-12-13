import { APP_NAME } from "@/constants/env";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { ToastProvider } from "@/stores/ToastContext";
import { ToastContainer } from "@/components/ui/ToastContainer";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "Jelajahi kandang, kenali satwa, dan uji pengetahuanmu lewat kuis interaktif.",
  icons: { icon: "/images/logo.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- The App Router root layout shares this stylesheet across routes. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
      </head>
      <body
        className="min-h-full flex flex-col font-inter bg-background text-on-background"
        suppressHydrationWarning
      >
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            <RouteTransition>{children}</RouteTransition>
            <ToastContainer />
          </ToastProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
