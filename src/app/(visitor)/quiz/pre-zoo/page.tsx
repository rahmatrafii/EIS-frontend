import { PageTransition } from "@/components/layout/PageTransition";
import { PreZooContent } from "./PreZooContent"; 

export const metadata = {
  title: "Kuis Awal Petualangan",
  description: "Uji pengetahuan satwamu sebelum memulai kunjungan.",
};

export default function PreZooPage() {
  return (
    <PageTransition>
      <PreZooContent />
    </PageTransition>
  );
}
