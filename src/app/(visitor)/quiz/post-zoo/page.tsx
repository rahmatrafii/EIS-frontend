import { PageTransition } from "@/components/layout/PageTransition";
import { PostZooContent } from "./PostZooContent";

export const metadata = {
  title: "Kuis Akhir Petualangan",
  description: "Uji kembali pengetahuan satwamu sebelum mengakhiri kunjungan.",
};

export default function PostZooPage() {
  return (
    <PageTransition>
      <PostZooContent />
    </PageTransition>
  );
}
