import { useId } from "react";
import styles from "./visit-score-comparison.module.css";

interface VisitScoreComparisonProps {
  before: number | null;
  after: number | null;
}

export function VisitScoreComparison({ before, after }: VisitScoreComparisonProps) {
  const heading = useId();
  const difference = before !== null && after !== null ? after - before : null;
  const scores = [
    { label: "Kuis awal", score: before },
    { label: "Kuis akhir", score: after },
  ];

  return (
    <section className={styles.comparison} aria-labelledby={heading}>
      <h2 id={heading}>Perbandingan skor kuis</h2>
      <ul className={styles.scores}>
        {scores.map(({ label, score }) => (
          <li key={label}>
            <div className={styles.scoreLine}>
              <span>{label}</span>
              <strong>{score === null ? "Belum tersedia" : `${score} / 100`}</strong>
            </div>
            <div className={styles.track} aria-hidden="true">
              {score !== null && <span style={{ scale: `${Math.max(0, Math.min(100, score)) / 100} 1` }} />}
            </div>
          </li>
        ))}
      </ul>
      {difference !== null && (
        <p className={styles.difference}>
          Perubahan skor <strong>{difference > 0 ? "+" : ""}{difference} poin</strong>
        </p>
      )}
    </section>
  );
}
