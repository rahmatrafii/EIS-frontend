// src/app/(visitor)/home/page.tsx
import type { Metadata } from "next";
import { HomeContent } from "./HomeContent";

export const metadata: Metadata = {
  title: "Beranda",
  description: "Mulai petualanganmu, jelajahi kandang, dan lihat catatan kunjunganmu.",
};

export default function HomePage() {
  return <HomeContent />;
}
