import { expect, test } from "@playwright/test";

const questions = [
  { id: 1, questionText: "Apa peran harimau di ekosistem hutan?", optionA: "Predator puncak", optionB: "Penyebar utama biji", optionC: "Penyerbuk bunga", optionD: "Pemakan rumput" },
  { id: 2, questionText: "Apa yang paling membantu satwa berpindah saat hutan terpisah oleh jalan?", optionA: "Memasang lebih banyak lampu di sepanjang jalan", optionB: "Menghubungkan kembali habitat dengan koridor berhutan", optionC: "Membuka lahan yang lebih luas di kedua sisi jalan", optionD: "Memindahkan semua satwa ke satu petak yang sama" },
];

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await page.addInitScript(() => {
    localStorage.setItem("eis_token", "fixture-pre-visit-jwt");
    sessionStorage.setItem("eis_active_session", "8");
  });
  await page.route("**/api/v1/quizzes/result/8", route => route.fulfill({
    json: { success: true, data: { hasPreZoo: false } },
  }));
  await page.route("**/api/v1/users/profile", route => route.fulfill({
    json: { success: true, data: { id: 1, name: "Pengunjung Uji", age: 24, ageCategory: "ADULT", role: "VISITOR" } },
  }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { success: true, data: { activeSession: null, latestCompletedSession: null } },
  }));
  await page.route("**/api/v1/exhibits", route => route.fulfill({
    json: { success: true, data: { items: [] } },
  }));
});

test("pre-visit quiz retains answers after a failed submission on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.route("**/api/v1/quizzes/fetch?*", route => route.fulfill({
    json: { success: true, data: { id: 9, quizType: "PRE_ZOO", questions } },
  }));
  let submissionCount = 0;
  await page.route("**/api/v1/quizzes/submit", route => {
    expect(route.request().postDataJSON()).toEqual({
      sessionId: 8,
      quizId: 9,
      answers: [{ questionId: 1, chosenOption: "A" }, { questionId: 2, chosenOption: "B" }],
    });
    if (++submissionCount === 1) {
      return route.fulfill({
        status: 503,
        json: { success: false, message: "Server sedang sibuk." },
      });
    }
    return route.fulfill({
      json: { success: true, data: {
        totalQuestions: 2, correctAnswers: 1, finalScore: 50,
        answers: [{ questionId: 1, chosenOption: "A", isCorrect: true, correctOption: "A" }],
      } },
    });
  });

  await page.goto("/quiz/pre-zoo");
  const next = page.getByRole("button", { name: "Selanjutnya" });
  await expect(next).toBeDisabled();
  const first = page.getByRole("radio", { name: "Predator puncak" });
  await page.getByRole("link", { name: "Tutup kuis" }).focus();
  await page.keyboard.press("Tab");
  await expect(first).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Penyebar utama biji" })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(first).toBeChecked();
  await next.click();

  await expect(page.getByRole("progressbar", { name: "Progres kuis" })).toHaveAttribute("value", "2");
  const answer = page.getByRole("radio", { name: "Menghubungkan kembali habitat dengan koridor berhutan" });
  await answer.check();
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(first).toBeChecked();
  await next.click();
  await expect(answer).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.getByRole("button", { name: "Selesai & Lihat Hasil" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Server sedang sibuk." })).toBeFocused();
  await expect(answer).toBeChecked();
  await page.getByRole("button", { name: "Coba kirim lagi" }).click();
  await expect(page.getByRole("heading", { name: "Hasil Kuis Awal" })).toBeFocused();
  await expect(page.getByText("Kunci jawaban", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Mulai Jelajahi Kebun Binatang" }).click();
  await expect(page).toHaveURL(/\/home$/);
});

test("pre-visit shows loading, load retry, an empty quiz and a working exit", async ({ page }) => {
  let failLoad: () => void = () => {};
  const pending = new Promise<void>(resolve => { failLoad = resolve; });
  let quizLoads = 0;

  await page.route("**/api/v1/quizzes/fetch?*", async route => {
    if (++quizLoads === 1) {
      await pending;
      return route.fulfill({ status: 503, json: { success: false, message: "Soal gagal dimuat." } });
    }
    return route.fulfill({ json: { success: true, data: { id: 9, quizType: "PRE_ZOO", questions: [] } } });
  });

  await page.goto("/quiz/pre-zoo");
  await expect(page.getByRole("status").filter({ hasText: "Menyiapkan kuis" })).toBeVisible();
  failLoad();
  await expect(page.getByRole("alert").filter({ hasText: "Soal gagal dimuat." })).toBeVisible();
  await page.getByRole("button", { name: "Muat ulang kuis" }).click();
  await expect(page.getByRole("heading", { name: "Soal kuis belum tersedia" })).toBeVisible();
  await page.getByRole("link", { name: "Tutup kuis" }).click();
  await expect(page).toHaveURL(/\/home$/);
});

test("question motion follows navigation direction and stops with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/api/v1/quizzes/fetch?*", route => route.fulfill({
    json: { success: true, data: { id: 9, quizType: "PRE_ZOO", questions } },
  }));
  await page.addInitScript(() => {
    document.addEventListener("animationstart", ({ target }) => {
      if (!(target instanceof HTMLFieldSetElement)) return;
      const offset = Number.parseFloat(getComputedStyle(target).translate);
      const previous = document.body.dataset.questionMotion ?? "";
      document.body.dataset.questionMotion = `${previous}${Math.sign(offset)},`;
    });
  });

  await page.goto("/quiz/pre-zoo");
  const firstQuestion = page.getByRole("heading", { name: questions[0].questionText });
  const secondQuestion = page.getByRole("heading", { name: questions[1].questionText });
  const next = page.getByRole("button", { name: "Selanjutnya" });
  const motion = page.locator("body");

  await expect(motion).toHaveAttribute("data-question-motion", "0,");
  await page.getByRole("radio", { name: questions[0].optionA }).check();
  await next.click();
  await expect(secondQuestion).toBeFocused();
  await expect(motion).toHaveAttribute("data-question-motion", "0,1,");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(firstQuestion).toBeFocused();
  await expect(motion).toHaveAttribute("data-question-motion", "0,1,-1,");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await next.click();
  await expect(secondQuestion).toBeFocused();
  await expect(page.locator("fieldset")).toHaveCSS("animation-name", "none");
  await expect(motion).toHaveAttribute("data-question-motion", "0,1,-1,");
});
