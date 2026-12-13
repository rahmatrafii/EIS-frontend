import { APP_NAME } from "@/constants/env";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import styles from "./welcome.module.css";

const sceneDetails = [
  { name: "monkey", width: 320, height: 451 },
  { name: "macaw", width: 360, height: 296 },
  { name: "butterfly", width: 120, height: 82 },
  { name: "fern", width: 220, height: 324 },
  { name: "frog", width: 210, height: 154 },
];

export function WelcomeHero() {
  return (
    <main className={styles.page}>
      <div className={styles.welcome}>
        <div className={styles.scene}>
          <Image
            src="/images/welcome/rainforest.webp"
            alt=""
            fill
            preload
            unoptimized
            className={styles.forest}
          />
          <Image
            src="/images/welcome/tiger.webp"
            alt=""
            width={720}
            height={730}
            sizes="(min-width: 80rem) 360px, (min-width: 52rem) 30vw, 49vw"
            loading="eager"
            className={styles.tiger}
          />
          <Image
            src="/images/welcome/foliage.webp"
            alt=""
            width={600}
            height={360}
            sizes="(min-width: 80rem) 400px, (min-width: 52rem) 32vw, 62vw"
            loading="eager"
            className={styles.foliage}
          />
          {sceneDetails.map(({ name, width, height }) => (
            <Image
              key={name}
              src={`/images/welcome/${name}.webp`}
              alt=""
              width={width}
              height={height}
              unoptimized
              className={`${styles.sceneDetail} ${styles[name]}`}
            />
          ))}
          <div className={styles.brand}>
            <Image src="/images/logo.svg" alt="" width={32} height={32} />
            {APP_NAME}
          </div>
        </div>

        <div className={styles.content}>
          <div className={styles.intro}>
            <h1 className={styles.title}>
              Jelajahi <span>dunia satwa</span>
            </h1>
            <p className={styles.description}>
              Pindai kode QR di kandang, kenali satwanya, lalu uji pengetahuanmu
              lewat kuis.
            </p>
            <div className={styles.actions}>
              <Link href={ROUTES.register} className={styles.register}>
                Daftar akun
                <ArrowRight aria-hidden="true" size={19} />
              </Link>
              <Link href={ROUTES.login} className={styles.login}>
                Masuk ke akun
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
