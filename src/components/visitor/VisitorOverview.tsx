import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { APP_NAME } from "@/constants/env";
import { PageTransition } from "@/components/layout/PageTransition";
import { cn } from "@/lib/cn";
import styles from "./visitor-overview.module.css";
import visit from "./visit.module.css";

export function VisitorOverview({ title, backHref, backLabel, headingRef, intro, children }: {
  title: string;
  backHref?: string;
  backLabel?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PageTransition className={visit.page}>
      <main className={cn(visit.wrap, styles.stack)}>
        <header className={styles.topbar}>
          {backHref && (
            <Link href={backHref} className={visit.iconButton} aria-label={backLabel ?? "Kembali"}>
              <ArrowLeft aria-hidden="true" size={20} />
            </Link>
          )}
          <span className={cn(visit.brand, styles.brand)}>
            <Image src="/images/logo.svg" alt="" width={28} height={28} /> {APP_NAME}
          </span>
        </header>
        <div className={styles.hero}>
          <h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{title}</h1>
          {intro}
        </div>
        {children}
      </main>
    </PageTransition>
  );
}

export function VisitorOverviewState({ message, error, onRetry, children }: {
  message: string;
  error?: boolean;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <p role={error ? "alert" : "status"} className={styles.muted}>{message}</p>
      {(onRetry || children) && (
        <div className={styles.actions}>
          {onRetry && <button type="button" onClick={onRetry} className={visit.primary}>Coba lagi</button>}
          {children}
        </div>
      )}
    </section>
  );
}
