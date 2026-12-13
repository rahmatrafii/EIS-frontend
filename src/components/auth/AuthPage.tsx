import { APP_NAME } from "@/constants/env";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageTransition } from "@/components/layout/PageTransition";
import { ROUTES } from "@/constants/routes";
import styles from "./auth.module.css";

const animals = {
  tiger: { width: 720, height: 730 },
  macaw: { width: 360, height: 296 },
};

interface AuthPageProps {
  title: string;
  description: string;
  animal: keyof typeof animals;
  backHref?: string;
  onBack?: () => void;
  children: ReactNode;
}

export function AuthPage({ title, description, animal, backHref = ROUTES.welcome, onBack, children }: AuthPageProps) {
  return (
    <PageTransition className={styles.page}>
      <main className={styles.layout}>
        <div className={styles.scene} aria-hidden="true">
          <Image
            src="/images/welcome/rainforest.webp"
            alt=""
            fill
            unoptimized
            fetchPriority="high"
            loading="eager"
            className={styles.forest}
          />
          <Image
            src={`/images/welcome/${animal}.webp`}
            alt=""
            {...animals[animal]}
            sizes="(min-width: 48rem) 320px, 180px"
            className={`${styles.animal} ${styles[animal]}`}
          />
          <Image
            src="/images/welcome/foliage.webp"
            alt=""
            width={600}
            height={360}
            sizes="(min-width: 48rem) 280px, 175px"
            className={styles.foliage}
          />
        </div>

        <div className={styles.panel}>
          <header className={styles.header}>
            {onBack ? (
              <button type="button" className={styles.back} onClick={onBack}>
                <ArrowLeft aria-hidden="true" size={18} />
                Ubah email
              </button>
            ) : (
              <Link href={backHref} className={styles.back}>
                <ArrowLeft aria-hidden="true" size={18} />
                Kembali
              </Link>
            )}
            <span className={styles.brand}>
              <Image src="/images/logo.svg" alt="" width={26} height={26} />
              {APP_NAME}
            </span>
          </header>

          <div className={styles.content} data-otp-step={onBack ? true : undefined}>
            <div className={styles.intro}>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            {children}
          </div>
        </div>
      </main>
    </PageTransition>
  );
}
