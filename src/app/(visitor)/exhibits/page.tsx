import { APP_NAME } from "@/constants/env";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageTransition } from "@/components/layout/PageTransition";
import { ExhibitCatalog } from "@/components/visitor/ExhibitCatalog";
import visitStyles from "@/components/visitor/visit.module.css";
import { ROUTES } from "@/constants/routes";

export const metadata: Metadata = {
  title: "Jelajahi Kandang",
  description: "Lihat daftar kandang satwa berdasarkan zona kebun binatang.",
};

export default function ExhibitsPage() {
  return (
    <PageTransition className={visitStyles.page}>
      <main className={visitStyles.wrap}>
        <header className={visitStyles.topbar}>
          <Link href={ROUTES.home} className={visitStyles.iconButton} aria-label="Kembali ke Beranda">
            <ArrowLeft aria-hidden="true" size={20} />
          </Link>
          <span className={visitStyles.brand}>
            <Image src="/images/logo.svg" alt="" width={28} height={28} />
            {APP_NAME}
          </span>
        </header>

        <ExhibitCatalog />
      </main>
    </PageTransition>
  );
}
