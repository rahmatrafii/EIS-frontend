import { Suspense } from "react";
import { PageTransition } from "@/components/layout/PageTransition";
import { PageLoader } from "@/components/ui/PageLoader";
import { ScoreContent } from "./ScoreContent";

export const metadata = {
  title: "ZOO - Educational Impact Score",
  description: "Lihat pencapaian dan nilai evaluasi hasil kunjungan belajarmu di ZOO.",
};

export default function ScorePage() {
  return (
    <PageTransition>
      <Suspense fallback={<PageLoader text="Menghitung nilai rapor belajarmu..." minHeight="min-h-[60vh]" />}>
        <ScoreContent />
      </Suspense>
    </PageTransition>
  );
}
