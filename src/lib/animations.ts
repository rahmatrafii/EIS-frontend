import type { Variants } from "framer-motion";

// Fade in sederhana
export const fadeIn: Variants = {
  hidden: { opacity: 0.8 },
  visible: { opacity: 1, transition: { duration: 0.16, ease: "easeOut" } },
};

// Fade + slide dari bawah (untuk card, modal, welcome content)
export const fadeInUp: Variants = {
  hidden: { opacity: 0.8, y: 5 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: [0.2, 0.65, 0.35, 1] },
  },
};

// Container untuk stagger anak-anaknya
export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.03,
    },
  },
};

// Item anak untuk stagger (dipakai dengan staggerContainer)
export const staggerItem = fadeInUp;

// Scale in (untuk modal, popup)
export const scaleIn: Variants = {
  hidden: { opacity: 0.8, scale: 0.98 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.2, ease: [0.2, 0.65, 0.35, 1] },
  },
  exit: {
    opacity: 0.8,
    transition: { duration: 0.12 },
  },
};

// Slide up dari bawah (untuk bottom sheet modal)
export const slideUp: Variants = {
  hidden: { y: 12, opacity: 0.8 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.22, ease: [0.2, 0.65, 0.35, 1] },
  },
  exit: {
    opacity: 0.8,
    transition: { duration: 0.14, ease: "easeIn" },
  },
};
