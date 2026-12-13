import { expect, test } from "@playwright/test";

const visit = {
  id: 8, isCompleted: true, visitDate: "2026-12-10T00:00:00Z",
  checkInAt: "2026-12-10T00:00:00Z", checkOutAt: "2026-12-10T01:00:00Z",
};

test("visitor scores open their details from the keyboard", async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await page.addInitScript(() => localStorage.setItem("eis_token", "fixture"));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route("**/api/v1/analytics/session/8", route => route.fulfill({ json: { data: {
    sessionSummary: { ...visit, sessionId: 8 },
    quizResults: { preTest: { finalScore: 70 }, postTest: { finalScore: 50 } },
    eisScore: {
      finalEisScore: 35, grade: "D", preZooScore: 70, postZooScore: 50, knowledgeGainScore: 0,
      engagementScore: 60, retention1wScore: null, retention1mScore: null, retentionScore: 0,
      totalExhibitsVisited: 1, totalDurationSeconds: 120,
    },
  } } }));
  await page.goto("/score?session_id=8");
  await expect(page.getByRole("heading", { level: 1, name: "Skor EIS" })).toBeVisible();
  const knowledge = page.locator("summary").filter({ hasText: "Pengetahuan" });
  await knowledge.press("Enter");
  await expect(page.getByText("70 / 100", { exact: true })).toBeVisible();
  await expect(page.getByText("-20 poin", { exact: true })).toBeVisible();
  await knowledge.press("Space");
  await expect(page.getByText("-20 poin", { exact: true })).toBeHidden();
  await expect(page.locator("summary").getByText("Belum dikerjakan", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("retention status leaves unconfirmed schedules empty and keeps available quiz links", async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await page.addInitScript(() => localStorage.setItem("eis_token", "fixture"));
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: { email: "uji@example.test" } } }));
  await page.route("**/api/v1/sessions/history?*", route => route.fulfill({ json: { data: {
    page: 1, totalCount: 1, items: [visit],
  } } }));
  await page.route("**/api/v1/quizzes/retention-status?*", route => route.fulfill({ json: { data: [{
    id: 17, sessionId: 8, quizType: "RETENTION_1W", status: "SENT", token: "fixture-quiz",
    scheduledAt: "2026-12-17T01:00:00Z", expiresAt: "2099-12-18T01:00:00Z",
  }] } }));
  await page.goto("/profile/retention-status");
  await expect(page.getByRole("heading", { level: 1, name: "Status kuis lanjutan" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka kuis H+7" }).last()).toHaveAttribute("href", "/retention/fixture-quiz");
  await expect(page.getByText("Belum ada jadwal", { exact: true })).toBeVisible();
  await expect(page.getByText(/9 Januari/)).toHaveCount(0);
});

test("the public retention quiz preserves selected answers through a failed submission", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route("**/api/v1/retention/quiz/fixture-quiz", route => route.fulfill({ json: { data: {
    quizType: "RETENTION_1W", questions: [{ id: 1, questionText: "Apa makanan harimau?", optionA: "Daun", optionB: "Daging" }],
  } } }));
  let sends = 0;
  await page.route("**/api/v1/retention/submit/fixture-quiz", route => {
    expect(route.request().postDataJSON()).toEqual({ answers: [{ questionId: 1, chosenOption: "B" }] });
    return ++sends === 1 ? route.fulfill({ status: 503, json: { message: "Server sedang sibuk." } })
      : route.fulfill({ json: { data: { attempt: { correctAnswers: 1, totalQuestions: 1, finalScore: 100 }, answers: [] } } });
  });
  await page.goto("/retention/fixture-quiz");
  const answer = page.getByRole("radio", { name: "Daging" });
  await answer.check();
  await expect(page.getByRole("progressbar", { name: "Soal dijawab" })).toHaveAttribute("value", "1");
  await page.getByRole("button", { name: "Kirim jawaban" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Server sedang sibuk.");
  await expect(answer).toBeChecked();
  await page.getByRole("button", { name: "Coba kirim lagi" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hasil kuis lanjutan" })).toBeFocused();
  await expect(page.getByText("Kunci jawaban", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Masuk ke akun" })).toHaveAttribute("href", "/login");
});

test("visitor media sheets keep the controls keyboard reachable and restore focus", async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await page.addInitScript(() => {
    localStorage.setItem("eis_token", "fixture");
    sessionStorage.setItem("eis_current_exhibit", JSON.stringify({ id: 2, name: "Harimau Sumatra" }));
    sessionStorage.setItem("eis_current_interaction_id", "51");
    sessionStorage.setItem("eis_current_media", JSON.stringify([
      { mediaType: "AUDIO", fileUrl: "/fixture-wave.wav" },
      { mediaType: "VIDEO", fileUrl: "/fixture-video.mp4" },
      { mediaType: "IMAGE_INFOGRAPHIC", fileUrl: "/images/exhibit/harimau-sumatra.webp" },
    ]));
  });
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: { age: 15 } } }));
  await page.route("**/api/v1/track/interact", route => route.fulfill({ json: { data: {} } }));
  // Two seconds of PCM silence is enough to exercise the real browser audio controls.
  const wav = Buffer.alloc(44 + 32000);
  wav.write("RIFF", 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(32000, 40);
  await page.route("**/fixture-wave.wav", route => route.fulfill({ contentType: "audio/wav", body: wav }));
  await page.route("**/fixture-video.mp4", route => route.fulfill({ status: 404 }));
  await page.goto("/exhibit/2");

  const audio = page.getByRole("button", { name: "Audio", exact: true });
  await audio.press("Enter");
  const player = page.getByRole("dialog", { name: "Suara Harimau Sumatra" });
  const slider = player.getByRole("slider", { name: "Posisi audio" });
  await expect(slider).toBeEnabled();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("0.25");
  await player.getByRole("button", { name: "Putar audio" }).press("Enter");
  await expect(player.getByRole("button", { name: "Jeda audio" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(audio).toBeFocused();

  await page.getByRole("button", { name: "Video", exact: true }).press("Enter");
  const video = page.getByRole("dialog", { name: "Tonton Video Harimau Sumatra" });
  await expect(video.locator("video")).toHaveAttribute("controls", "");
  await expect(video.getByRole("status")).toContainText("Video belum bisa diputar.");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Infografis", exact: true }).press("Enter");
  const infographic = page.getByRole("dialog", { name: "Infografis Harimau Sumatra" });
  await infographic.getByRole("button", { name: "Perbesar gambar" }).press("Enter");
  await expect(infographic.getByRole("region")).toHaveAttribute("tabindex", "0");
  await infographic.getByRole("button", { name: "Kembalikan ukuran awal" }).press("Enter");
  await expect(infographic.getByRole("button", { name: "Perkecil gambar" })).toBeDisabled();
});
