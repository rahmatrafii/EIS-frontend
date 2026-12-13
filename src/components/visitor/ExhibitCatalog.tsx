"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, MapPin, PawPrint } from "lucide-react";

import { MediaImage } from "@/components/ui/MediaImage";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { getExhibitCatalog } from "@/services/exhibit.service";
import type { ApiResult } from "@/types/api.types";
import type { ExhibitCatalogItem } from "@/types/exhibit.types";
import styles from "./exhibit-catalog.module.css";
import visitStyles from "./visit.module.css";

function zoneLabel(exhibit: ExhibitCatalogItem) {
  return exhibit.zoneName.trim() || "Zona belum tercatat";
}

function ExhibitCard({ exhibit, preview }: { exhibit: ExhibitCatalogItem; preview: boolean }) {
  const nameId = useId();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageUrl = exhibit.imageUrl !== failedImage ? exhibit.imageUrl : null;

  return (
    <article className={styles.card} aria-labelledby={nameId}>
      {imageUrl ? (
        <MediaImage
          src={imageUrl}
          alt={`Foto ${exhibit.name}`}
          width={640}
          height={400}
          sizes="(min-width: 42rem) 285px, 45vw"
          className={styles.photo}
          onError={() => setFailedImage(imageUrl)}
        />
      ) : (
        <div className={styles.photoPlaceholder} aria-hidden="true"><PawPrint size={28} /></div>
      )}
      <div className={styles.cardBody}>
        <h3 id={nameId}>{exhibit.name}</h3>
        {preview && <p className={styles.zone}>{zoneLabel(exhibit)}</p>}
        {exhibit.visited && (
          <span className={styles.visited}><Check aria-hidden="true" size={14} /> Sudah dikunjungi</span>
        )}
      </div>
    </article>
  );
}

function ExhibitCards({ items, preview = false, filtered = false }: {
  items: ExhibitCatalogItem[];
  preview?: boolean;
  filtered?: boolean;
}) {
  return (
    <ul role="list" className={cn(styles.cards, preview && styles.previewCards, filtered && styles.filteredCards)}>
      {items.map(exhibit => (
        <li key={exhibit.id}><ExhibitCard exhibit={exhibit} preview={preview} /></li>
      ))}
    </ul>
  );
}

export function ExhibitCatalog({ preview = false }: { preview?: boolean }) {
  const [catalog, setCatalog] = useState<ApiResult<{ items: ExhibitCatalogItem[] }> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedZone, setSelectedZone] = useState("");
  const headingId = useId();
  const filterId = useId();
  const Heading = preview ? "h2" : "h1";

  useEffect(() => {
    const controller = new AbortController();
    void getExhibitCatalog(controller.signal).then(result => {
      if (!controller.signal.aborted) setCatalog(result);
    });
    return () => controller.abort();
  }, [attempt]);

  let content: ReactNode;
  if (!catalog) {
    content = <p className={visitStyles.muted} role="status">Memuat katalog kandang…</p>;
  } else if (!catalog.success) {
    content = (
      <div>
        <p className={visitStyles.muted} role="alert">Katalog kandang belum bisa dimuat.</p>
        <button type="button" className={visitStyles.textButton} onClick={() => {
          setCatalog(null);
          setAttempt(current => current + 1);
        }}>
          Coba lagi
        </button>
      </div>
    );
  } else if (catalog.data.items.length === 0) {
    content = <p className={visitStyles.muted}>Belum ada kandang yang tersedia di katalog.</p>;
  } else {
    const byZone = new Map<string, ExhibitCatalogItem[]>();
    for (const exhibit of catalog.data.items) {
      const zone = zoneLabel(exhibit);
      const group = byZone.get(zone);
      if (group) group.push(exhibit);
      else byZone.set(zone, [exhibit]);
    }

    if (preview) {
      const groups = [...byZone.values()];
      const featured = [
        ...groups.flatMap(items => items.slice(0, 1)),
        ...groups.flatMap(items => items.slice(1)),
      ].slice(0, 3);
      const inZone = byZone.get(selectedZone);
      const zones = ["", ...byZone.keys()];
      content = (
        <>
          <div className={styles.zoneChoices} role="group" aria-label="Filter zona kandang">
            {zones.map(zone => (
              <button key={zone} type="button" aria-pressed={selectedZone === zone} onClick={() => setSelectedZone(zone)}>
                {zone === "" && <MapPin aria-hidden="true" size={17} />}
                {zone || "Semua zona"}
              </button>
            ))}
          </div>
          <p className="sr-only" role="status">
            {inZone ? `${inZone.length} kandang di ${selectedZone}` : "Menampilkan pilihan kandang dari berbagai zona"}
          </p>
          <ExhibitCards key={selectedZone} items={inZone ?? featured} preview filtered={Boolean(inZone)} />
          <Link href={ROUTES.exhibit.catalog} className={cn(visitStyles.textButton, styles.allLink)}>
            Lihat semua kandang <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </>
      );
    } else {
      const groups = [...byZone].filter(([zone]) => !selectedZone || zone === selectedZone);
      const visibleCount = groups.reduce((count, [, items]) => count + items.length, 0);
      content = (
        <>
          <div className={styles.filters}>
            <div className={styles.filterField}>
              <label htmlFor={filterId}>Zona kandang</label>
              <select id={filterId} value={selectedZone} onChange={event => setSelectedZone(event.target.value)}>
                <option value="">Semua zona</option>
                {[...byZone.keys()].map(zone => <option key={zone} value={zone}>{zone}</option>)}
              </select>
            </div>
            <p className={visitStyles.muted} role="status">{visibleCount} kandang</p>
          </div>
          {groups.map(([zone, items]) => (
            <div key={zone} className={styles.zoneGroup}>
              <h2 className={visitStyles.sectionTitle}>{zone}</h2>
              <ExhibitCards items={items} />
            </div>
          ))}
        </>
      );
    }
  }

  return (
    <section
      id={preview ? "jelajahi-kandang" : undefined}
      tabIndex={preview ? -1 : undefined}
      aria-labelledby={headingId}
      className={cn(styles.catalog, visitStyles.enter, preview && styles.preview)}
    >
      <header className={styles.intro}>
        <Heading id={headingId} className={preview ? visitStyles.sectionTitle : visitStyles.title}>Jelajahi kandang</Heading>
        <p className={visitStyles.muted}>
          {preview ? "Pilih zona untuk melihat satwa yang bisa kamu temui." : "Pilih zona, lalu cari kode QR di papan informasi kandang untuk membuka materi satwa."}
        </p>
      </header>
      {content}
    </section>
  );
}
