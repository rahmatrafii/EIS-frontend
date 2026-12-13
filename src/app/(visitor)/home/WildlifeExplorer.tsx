"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Binoculars, Check, ChevronDown, RotateCcw } from "lucide-react";

import styles from "@/components/visitor/visit.module.css";
import { cn } from "@/lib/cn";
import { HomeSectionLink, homeScrollBehavior } from "./HomeSectionLink";
import home from "./home.module.css";
import explorer from "./wildlife.module.css";
import { wildlife, wildlifeQuiz } from "./wildlife";

const portraitChoices = [wildlife.lorikeet, wildlife.elephant];

export function WildlifePortrait() {
  const [selected, setSelected] = useState(0);
  const photo = portraitChoices[selected];

  return (
    <figure className={explorer.portrait}>
      <div className={explorer.portraitImage}>
        {portraitChoices.map((choice, index) => (
          <Image
            key={choice.src}
            src={choice.src}
            alt={choice.description}
            aria-hidden={selected !== index}
            fill
            unoptimized
            loading="eager"
            fetchPriority={index === 0 ? "high" : "auto"}
            className={cn(explorer.wildPhoto, explorer.portraitLayer, choice === wildlife.lorikeet && explorer.bird)}
          />
        ))}
        <span className={explorer.photoLabel} aria-live="polite">{photo.name}</span>
      </div>
      <div className={explorer.photoSwitch} role="group" aria-label="Pilih foto satwa">
        {portraitChoices.map((choice, index) => (
          <button key={choice.src} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <Image src={choice.src} alt="" width={33} height={33} unoptimized />
            <span>{choice.name}</span>
          </button>
        ))}
      </div>
    </figure>
  );
}

export function WildlifeQuiz() {
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const focusAfterMove = useRef(false);
  const questionRef = useRef<HTMLFieldSetElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const question = wildlifeQuiz[round];
  const correct = checked && answer === question?.animal.name;

  useEffect(() => {
    if (!focusAfterMove.current) return;
    focusAfterMove.current = false;
    const destination = questionRef.current ?? resultRef.current;
    destination?.focus({ preventScroll: true });
    destination?.scrollIntoView({ block: "nearest", behavior: homeScrollBehavior() });
  }, [round]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question || !answer) return;

    if (!checked) {
      setChecked(true);
      if (answer === question.animal.name) setScore(current => current + 1);
      return;
    }

    focusAfterMove.current = true;
    setAnswer("");
    setChecked(false);
    setRound(current => current + 1);
  }

  return (
    <section id="tebak-satwa" className={explorer.game} aria-labelledby="tebak-title" tabIndex={-1}>
      <header className={explorer.gameHeader}>
        <span className={explorer.gameIcon}><Binoculars aria-hidden="true" size={23} /></span>
        <div>
          <h2 id="tebak-title" className={home.notesTitle}>Tebak satwa</h2>
          <p>Amati fotonya dan baca petunjuknya. Ada {wildlifeQuiz.length} satwa untuk kamu tebak.</p>
        </div>
      </header>

      {question ? (
        <div className={explorer.round} key={question.animal.src}>
          <div className={explorer.questionPhoto}>
            <Image src={question.animal.src} alt={question.animal.description} fill unoptimized className={explorer.wildPhoto} />
            <span className={explorer.photoLabel}>Satwa {round + 1} dari {wildlifeQuiz.length}</span>
          </div>
          <form onSubmit={handleSubmit} className={explorer.question}>
            <fieldset ref={questionRef} disabled={checked} tabIndex={-1} aria-describedby="wildlife-clue">
              <legend>Satwa apakah ini?</legend>
              <p id="wildlife-clue">{question.clue}</p>
              <div className={explorer.answers}>
                {question.choices.map(choice => (
                  <label key={choice} data-correct={checked && choice === question.animal.name}>
                    <input type="radio" name="wildlife-answer" value={choice} checked={choice === answer} onChange={() => setAnswer(choice)} />
                    <span>{choice}</span>
                    {checked && choice === question.animal.name && <Check aria-hidden="true" size={18} />}
                  </label>
                ))}
              </div>
            </fieldset>
            <div role="status" className={explorer.feedback} data-visible={checked}>
              <div>
                {checked && (
                  <div className={explorer.feedbackMessage}>
                    <strong>{correct ? "Tepat!" : "Tebakan yang bagus!"} Ini {question.animal.name}.</strong>
                    <p>{question.fact}</p>
                  </div>
                )}
              </div>
            </div>
            <button type="submit" className={cn(styles.primary, explorer.gameButton)} disabled={!answer}>
              {!checked ? "Cek jawaban" : round + 1 === wildlifeQuiz.length ? "Lihat hasil" : "Satwa berikutnya"}
              <ArrowRight aria-hidden="true" size={18} />
            </button>
          </form>
        </div>
      ) : (
        <div className={explorer.result}>
          <div>
            <h3 ref={resultRef} tabIndex={-1}>Petualangan foto selesai!</h3>
            <p>Kamu menebak {score} dari {wildlifeQuiz.length} satwa dengan benar.</p>
            <button type="button" className={cn(styles.primary, explorer.gameButton)} onClick={() => {
              focusAfterMove.current = true;
              setScore(0);
              setRound(0);
            }}>
              <RotateCcw aria-hidden="true" size={18} /> Main lagi
            </button>
          </div>
          <ul role="list">
            {wildlifeQuiz.map(({ animal }) => (
              <li key={animal.src}>
                <Image src={animal.src} alt="" width={150} height={100} unoptimized />
                <span>{animal.name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function VisitGuide() {
  return (
    <footer id="panduan-kunjungan" className={explorer.guide} aria-labelledby="visit-guide-title" tabIndex={-1}>
      <div className={explorer.guidePhoto}>
        <Image src={wildlife.flamingo.src} alt={wildlife.flamingo.description} fill unoptimized className={explorer.wildPhoto} />
        <span className={explorer.photoLabel}>{wildlife.flamingo.name}</span>
      </div>
      <div className={explorer.guideBody}>
        <h2 id="visit-guide-title" className={home.notesTitle}>Di depan kandang, cari tanda QR</h2>
        <p>Pindai kode di papan informasi untuk membuka cerita, kuis, dan permainan satwa itu.</p>
        <HomeSectionLink href="#mulai-kunjungan" className={styles.textButton}>
          Kembali ke aksi kunjungan <ArrowUpRight aria-hidden="true" size={18} />
        </HomeSectionLink>
        <details className={explorer.credits}>
          <summary>Sumber foto dan fakta <ChevronDown aria-hidden="true" size={16} /></summary>
          <p>Foto Wikimedia Commons diperkecil dan ditampilkan dengan potongan yang menyesuaikan layar.</p>
          <ul>
            {Object.values(wildlife).map(photo => (
              <li key={photo.src}><a href={photo.source}>{photo.name}</a> · {photo.author} · <a href={photo.license.href}>{photo.license.label}</a></li>
            ))}
          </ul>
          <ul>
            {wildlifeQuiz.map(({ animal, factSource }) => <li key={factSource}><a href={factSource}>Fakta {animal.name.toLowerCase()}</a></li>)}
          </ul>
        </details>
      </div>
    </footer>
  );
}
