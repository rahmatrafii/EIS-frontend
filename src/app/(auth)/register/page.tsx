import Link from "next/link";

import { AuthPage } from "@/components/auth/AuthPage";
import { RegisterForm } from "@/components/auth/RegisterForm";
import styles from "@/components/auth/auth.module.css";
import { ROUTES } from "@/constants/routes";

export default function RegisterPage() {
  return (
    <AuthPage
      title="Daftar akun"
      description="Simpan progres belajarmu saat menjelajahi kebun binatang."
      animal="tiger"
    >
      <RegisterForm />
      <p className={styles.alternate}>
        Sudah punya akun? <Link href={ROUTES.login}>Masuk</Link>
      </p>
    </AuthPage>
  );
}
