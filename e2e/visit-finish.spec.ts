import { expect, test } from "@playwright/test";

const checkInAt = "2026-12-09T22:15:00Z";
const checkOutAt = "2026-12-10T00:25:00Z";
const finishedVisit = { id: 8, userId: 1, visitDate: checkInAt, checkInAt, checkOutAt, isCompleted: true };
const analytics = {
  sessionSummary: {
    ...finishedVisit, sessionId: 8, totalExhibitsVisited: 1, totalDurationSeconds: 7800, favoriteMedia: "AUDIO",
  },
  exhibits: [{
    interactionId: 41, exhibitId: 2, exhibitName: "Harimau Sumatra", zoneName: "Hutan Sumatra",
    startTime: checkInAt, durationSeconds: 140, mediaClicked: { audio: true, video: false, visual: true, interactive: false },
  }],
  quizResults: { preTest: { finalScore: 75 }, postTest: { finalScore: 50 } },
  eisPreview: { score: 32, grade: "C" },
};
const questions = [
  { id: 1, questionText: "Apa makanan harimau?", optionA: "Daun", optionB: "Daging", optionC: "Biji", optionD: "Rumput" },
  { id: 2, questionText: "Apa manfaat loreng bagi harimau?", optionA: "Membantu terbang", optionB: "Menyimpan air", optionC: "Menyamar", optionD: "Menghangatkan tanah" },
];

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await page.addInitScript(() => {
    localStorage.setItem("eis_token", "fixture-jwt");
    if (!sessionStorage.getItem("fixture_initialized")) {
      sessionStorage.setItem("eis_active_session", "8");
      sessionStorage.setItem("fixture_initialized", "1");
    }
  });
  await page.route("**/api/v1/analytics/session/8", route => route.fulfill({ json: { data: analytics } }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { data: { activeSession: null, latestCompletedSession: finishedVisit } },
  }));
});

test("post-visit quiz preserves answers and recovers from submission and closure failures", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 690 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  let submissions = 0;
  let closures = 0;
  await page.route("**/api/v1/quizzes/fetch?*", route => route.fulfill({ json: { data: { id: 9, questions } } }));
  await page.route("**/api/v1/quizzes/result/8", route => route.fulfill({
    json: { data: { hasPreZoo: true, hasPostZoo: submissions >= 2, preZooScore: 75, postZooScore: 50, knowledgeGain: 0 } },
  }));
  await page.route("**/api/v1/quizzes/submit", route => {
    expect(route.request().postDataJSON()).toEqual({
      sessionId: 8, quizId: 9, answers: [{ questionId: 1, chosenOption: "B" }, { questionId: 2, chosenOption: "A" }],
    });
    return ++submissions === 1
      ? route.fulfill({ status: 503, json: { message: "Server sedang sibuk." } })
      : route.fulfill({ json: { data: {
        finalScore: 50, totalQuestions: 2, correctAnswers: 1,
        answers: [{ questionId: 1, chosenOption: "B", isCorrect: true, correctOption: "B" }],
      } } });
  });
  await page.route("**/api/v1/sessions/end", route => {
    expect(route.request().postDataJSON()).toEqual({ session_id: 8 });
    return ++closures === 1
      ? route.fulfill({ status: 503, json: { message: "Kunjungan belum bisa ditutup." } })
      : route.fulfill({ json: { data: finishedVisit } });
  });

  await page.goto("/quiz/post-zoo");
  await page.getByRole("button", { name: "Tutup kuis" }).press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Tutup kuis" })).toBeFocused();
  const firstAnswer = page.getByRole("radio", { name: "Daging" });
  await firstAnswer.check();
  await page.getByRole("button", { name: "Selanjutnya" }).click();
  await expect(page.getByRole("progressbar", { name: "Progres kuis" })).toHaveAttribute("value", "2");
  await expect(page.getByRole("heading", { name: questions[1].questionText })).toBeFocused();
  const finalAnswer = page.getByRole("radio", { name: "Membantu terbang" });
  await finalAnswer.check();
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(firstAnswer).toBeChecked();
  await page.getByRole("button", { name: "Selanjutnya" }).click();
  await expect(finalAnswer).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.getByRole("button", { name: "Selesai & lihat hasil" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Server sedang sibuk." })).toBeFocused();
  await expect(finalAnswer).toBeChecked();
  await page.getByRole("button", { name: "Coba kirim lagi" }).click();
  await expect(page.getByRole("heading", { name: "Jawaban kuis akhir sudah tersimpan" })).toBeVisible();
  await page.getByRole("button", { name: "Coba akhiri kunjungan lagi" }).click();
  await expect(page.getByRole("heading", { name: "Hasil kuis akhir" })).toBeFocused();
  expect(submissions).toBe(2);
  expect(closures).toBe(2);
  await expect(page.getByText("-25 poin", { exact: true })).toBeVisible();
  await expect(page.getByText("Kunci jawaban", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Lihat hasil kunjungan" }).click();
  await expect(page).toHaveURL(/\/visit-result\?session_id=8$/);
  await expect(page.getByRole("heading", { level: 1, name: "Hasil kunjungan" })).toBeVisible();
  await expect(page.getByText("-25 poin", { exact: true })).toBeVisible();
  await expect(page.getByText("Harimau Sumatra", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Lihat skor EIS" })).toHaveAttribute("href", "/score?session_id=8");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("visit results recover the latest visit and distinguish missing scores from zero", async ({ page }) => {
  let reads = 0;
  await page.route("**/api/v1/analytics/session/8", route => {
    if (++reads === 1) return route.fulfill({ status: 503, json: { message: "Ringkasan belum bisa diambil." } });
    return route.fulfill({ json: { data: {
      ...analytics,
      sessionSummary: { ...analytics.sessionSummary, totalExhibitsVisited: 0, favoriteMedia: null },
      quizResults: { preTest: null, postTest: { finalScore: 0 } },
      eisPreview: null,
      exhibits: [],
    } } });
  });
  await page.goto("/visit-result");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Ringkasan belum bisa diambil.");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  const scores = page.getByRole("region", { name: "Perbandingan skor kuis" });
  await expect(scores.getByText("Belum tersedia")).toBeVisible();
  await expect(scores.getByText("0 / 100")).toBeVisible();
  await expect(scores.getByText("Perubahan skor")).toHaveCount(0);
  await expect(page.getByText("Belum ada kandang yang tercatat.")).toBeVisible();
  await expect(page.getByText("17 Desember", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Kembali ke beranda" })).toHaveAttribute("href", "/home");
});
