import type { FormEventHandler } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { OtpCountdown } from "./OtpCountdown";
import { OtpInput } from "./OtpInput";
import styles from "./auth.module.css";

interface AuthOtpFormProps {
  email: string;
  submitLabel: string;
  canSubmit: boolean;
  isVerifying: boolean;
  isResending: boolean;
  canResend: boolean;
  timerKey: number;
  error: string | null;
  shakeTrigger: boolean;
  onChange: (code: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onResend: () => void;
  onCountdownComplete: () => void;
}

export function AuthOtpForm({
  email,
  submitLabel,
  canSubmit,
  isVerifying,
  isResending,
  canResend,
  timerKey,
  error,
  shakeTrigger,
  onChange,
  onSubmit,
  onResend,
  onCountdownComplete,
}: AuthOtpFormProps) {
  return (
    <>
      <p className={styles.otpDescription}>
        Periksa kotak masuk <strong>{email}</strong>. Kode berlaku selama 10 menit.
      </p>

      <form onSubmit={onSubmit} method="post" className={styles.otpForm}>
        <OtpInput
          onChange={onChange}
          disabled={isVerifying}
          hasError={!!error}
          shakeTrigger={shakeTrigger}
        />
        {error && <p role="alert" className={styles.otpError}>{error}</p>}
        <div className={styles.countdown}>
          {!canResend && <OtpCountdown key={timerKey} onComplete={onCountdownComplete} />}
        </div>
        <Button
          type="submit"
          size="lg"
          isLoading={isVerifying}
          disabled={!canSubmit}
          className={styles.submit}
        >
          {submitLabel}
          {!isVerifying && <ArrowRight aria-hidden="true" size={18} />}
        </Button>
      </form>

      <p className={styles.alternate}>
        Tidak menerima kode?{" "}
        <button
          type="button"
          onClick={onResend}
          disabled={!canResend || isResending}
          className={styles.resend}
        >
          {isResending ? "Mengirim..." : "Kirim ulang"}
        </button>
      </p>
    </>
  );
}
