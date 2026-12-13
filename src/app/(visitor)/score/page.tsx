import { Suspense } from "react";
import { VisitorOverview, VisitorOverviewState } from "@/components/visitor/VisitorOverview";
import { ScoreContent } from "./ScoreContent";

export const metadata = {
  title: "Educational Impact Score",
  description: "Lihat pencapaian dan nilai evaluasi hasil kunjungan belajarmu.",
};

export default function ScorePage() {
  return (
    <Suspense fallback={<VisitorOverview title="Skor EIS"><VisitorOverviewState message="Memuat skor…" /></VisitorOverview>}>
      <ScoreContent />
    </Suspense>
  );
}
