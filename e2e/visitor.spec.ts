import { expect, test, type Page } from "@playwright/test";

const startTime = "2026-12-10T00:37:00Z";
const visitor = { id: 1, name: "Pengunjung Fixture", role: "VISITOR", age: 24, ageCategory: "ADULT" };
const activeSession = {
  id: 8, userId: visitor.id, visitDate: startTime, checkInAt: startTime, isCompleted: false,
  quizAttempts: [{ finalScore: 70, quiz: { quizType: "PRE_ZOO" } }],
};
const completedSession = { ...activeSession, id: 7, isCompleted: true, checkOutAt: startTime };

test.beforeEach(async ({ context, baseURL, page }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await context.addInitScript(() => {
    if (sessionStorage.getItem("fixture_seeded")) return;
    sessionStorage.setItem("fixture_seeded", "1");
    localStorage.setItem("eis_token", "fixture-jwt");
  });
  await page.route("**/api/v1/exhibits", route => route.fulfill({
    json: { success: true, data: { items: [] } },
  }));
});

const exhibitCatalog = [
  { id: 1, name: "Kakatua", zoneName: "Zona Burung", imageUrl: "/images/welcome/macaw.webp", visited: false },
  { id: 2, name: "Merak", zoneName: "Zona Burung", imageUrl: null, visited: false },
  { id: 3, name: "Harimau Sumatra", zoneName: "Zona Hutan", imageUrl: "/images/welcome/tiger.webp", visited: false },
  { id: 4, name: "Katak Pohon", zoneName: "Zona Rawa", imageUrl: "/images/welcome/frog.webp", visited: false },
  { id: 5, name: "Elang", zoneName: "Zona Burung", imageUrl: null, visited: false },
];

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`home shortcuts and photo transitions respect ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 375, height: 760 });
    await page.addInitScript(() => {
      const scrollIntoView = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (options) {
        if (this.id === "tebak-satwa") {
          document.documentElement.dataset.quizScroll = typeof options === "object" ? options.behavior : undefined;
        }
        scrollIntoView.call(this, options);
      };
    });
    await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: visitor } }));
    await page.route("**/api/v1/sessions/current", route => route.fulfill({
      json: { data: { activeSession: null, latestCompletedSession: null } },
    }));
    await page.goto("/home");

    const choices = page.getByRole("group", { name: "Pilih foto satwa" });
    await choices.getByRole("button", { name: "Gajah Asia" }).click();
    const elephant = page.getByRole("img", { name: /Seekor gajah dewasa/ });
    await expect(elephant).toBeVisible();
    await expect.poll(() => elephant.evaluate(image => (
      getComputedStyle(image).transitionDuration.split(",").some(duration => parseFloat(duration) > 0)
    ))).toBe(reducedMotion === "no-preference");
    await expect(page.getByRole("img", { name: /Burung berkepala biru/ })).toHaveCount(0);

    await page.getByRole("link", { name: "Main tebak satwa" }).press("Enter");
    await expect(page).toHaveURL(/\/home#tebak-satwa$/);
    const quiz = page.getByRole("region", { name: "Tebak satwa" });
    await expect(quiz).toBeFocused();
    await expect(quiz.getByRole("heading", { name: "Tebak satwa" })).toBeInViewport();
    await expect(page.locator("html")).toHaveAttribute("data-quiz-scroll", reducedMotion === "reduce" ? "instant" : "smooth");
  });
}

test("the first-visit home previews different zones and opens a filterable catalog", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: visitor } }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { data: { activeSession: null, latestCompletedSession: null } },
  }));
  await page.route("**/api/v1/exhibits", route => route.fulfill({ json: { data: { items: exhibitCatalog } } }));

  await page.goto("/home");
  await expect(page.getByRole("button", { name: "Mulai kunjungan baru" })).toBeVisible();
  const discovery = page.getByRole("region", { name: "Jelajahi kandang" });
  await expect(discovery.getByRole("article")).toHaveCount(2);
  await expect(discovery.getByText("Kakatua", { exact: true })).toBeVisible();
  await expect(discovery.getByText("Harimau Sumatra", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kandang dikunjungi" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await discovery.getByRole("button", { name: "Zona Burung" }).click();
  await expect(discovery.getByRole("button", { name: "Zona Burung" })).toHaveAttribute("aria-pressed", "true");
  await expect(discovery.getByRole("article")).toHaveCount(3);
  await expect(discovery.getByRole("article", { name: "Merak" })).toBeVisible();
  await expect(discovery.getByRole("article", { name: "Harimau Sumatra" })).toHaveCount(0);

  await discovery.getByRole("link", { name: "Lihat semua kandang" }).click();
  await expect(page).toHaveURL(/\/exhibits$/);
  await expect(page.getByRole("article")).toHaveCount(5);
  await page.getByLabel("Zona kandang").selectOption({ label: "Zona Burung" });
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByText("Merak", { exact: true })).toBeVisible();
  await expect(page.getByText("Harimau Sumatra", { exact: true })).toHaveCount(0);
});

test("the home wildlife game gives feedback, advances, and can be replayed", async ({ page }) => {
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: visitor } }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { data: { activeSession: null, latestCompletedSession: null } },
  }));
  await page.goto("/home");

  await page.getByRole("link", { name: "Main tebak satwa" }).click();
  await expect(page).toHaveURL(/#tebak-satwa$/);
  const game = page.getByRole("region", { name: "Tebak satwa" });
  await expect(game.getByRole("button", { name: "Cek jawaban" })).toBeDisabled();
  await game.getByRole("radio", { name: "Rakun", exact: true }).check();
  await game.getByRole("button", { name: "Cek jawaban" }).click();
  await expect(game.getByRole("status")).toContainText("Panda merah");
  await game.getByRole("button", { name: "Satwa berikutnya" }).click();
  await expect(game.getByRole("group", { name: "Satwa apakah ini?" })).toBeFocused();
  await game.getByRole("radio", { name: "Lemur ekor cincin" }).check();
  await game.getByRole("button", { name: "Cek jawaban" }).click();
  await expect(game.getByRole("status")).toContainText("Tepat!");
  await game.getByRole("button", { name: "Satwa berikutnya" }).click();
  await game.getByRole("radio", { name: "Kapibara" }).check();
  await game.getByRole("button", { name: "Cek jawaban" }).click();
  await game.getByRole("button", { name: "Lihat hasil" }).click();
  await expect(game.getByText("2 dari 3", { exact: false })).toBeVisible();
  await game.getByRole("button", { name: "Main lagi" }).click();
  await expect(game.getByRole("radio", { name: "Rakun", exact: true })).not.toBeChecked();
});

test("the catalog can be retried independently and marks visited exhibits in the preview", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 820 });
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: visitor } }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { data: { activeSession, latestCompletedSession: null } },
  }));
  await page.route("**/api/v1/analytics/session/8", route => route.fulfill({
    json: { data: { exhibits: [], quizResults: { preTest: { finalScore: 70 } } } },
  }));
  let catalogAvailable = false;
  await page.route("**/api/v1/exhibits", route => {
    if (!catalogAvailable) return route.fulfill({ status: 503, json: { message: "Katalog sedang sibuk." } });
    const items = exhibitCatalog.map(exhibit => ({ ...exhibit, visited: exhibit.id === 3 }));
    return route.fulfill({ json: { data: { items } } });
  });

  await page.goto("/home");
  const discovery = page.getByRole("region", { name: "Jelajahi kandang" });
  await expect(discovery.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Buka kamera" })).toBeEnabled();
  catalogAvailable = true;
  await discovery.getByRole("button", { name: "Coba lagi" }).click();
  await expect(discovery.getByRole("article")).toHaveCount(3);
  await expect(discovery.getByRole("article", { name: "Harimau Sumatra" }).getByText("Sudah dikunjungi")).toBeVisible();
  await expect(discovery.getByRole("article", { name: "Kakatua" }).getByText("Sudah dikunjungi")).toHaveCount(0);
});

test("an expired visitor leaves the protected page and keeps the return path", async ({ page }) => {
  await page.route("**/api/v1/**", route => route.fulfill({
    status: 401, json: { success: false, code: "UNAUTHORIZED", message: "Sesi kedaluwarsa" },
  }));
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login\?redirect=%2Fhome/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("eis_token"))).toBeNull();
});

test("the keyboard can dismiss the end dialog or open the final quiz", async ({ page }) => {
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { success: true, data: visitor } }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { success: true, data: { activeSession, latestCompletedSession: null } },
  }));
  await page.route("**/api/v1/analytics/session/8", route => route.fulfill({
    json: { success: true, data: { exhibits: [], quizResults: { preTest: { finalScore: 70 }, postTest: null } } },
  }));
  await page.route("**/api/v1/quizzes/result/8", route => route.fulfill({
    json: { success: true, data: { hasPreZoo: true, hasPostZoo: false } },
  }));
  await page.route("**/api/v1/quizzes/fetch?*", route => {
    expect(new URL(route.request().url()).searchParams.get("sessionId")).toBe("8");
    return route.fulfill({ json: { success: true, data: {
      id: 21, title: "Kuis Akhir Fixture", quizType: "POST_ZOO", ageCategory: "ADULT",
      questions: [{ id: 20, questionText: "Apa makanan harimau?", optionA: "Daging", optionB: "Rumput", optionC: "Batu", optionD: "Air", points: 10 }],
    } } });
  });
  await page.goto("/home");
  const end = page.getByRole("button", { name: "Akhiri Kunjungan", exact: true });
  await end.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Akhiri Kunjungan?" });
  await expect(dialog.getByRole("button", { name: "Batal" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(end).toBeFocused();
  await end.press("Enter");
  await dialog.getByRole("button", { name: "Ya, Mulai Kuis Akhir" }).click();
  await expect(page).toHaveURL(/\/quiz\/post-zoo$/);
  await expect(page.getByText("Apa makanan harimau?")).toBeVisible();
});

async function scan(page: Page, code: string) {
  await page.goto("/scan");
  await page.getByRole("button", { name: "Input Kode Manual" }).click();
  await page.getByRole("textbox", { name: "Kode QR kandang" }).fill(code);
  await page.getByRole("button", { name: "Cari Kandang" }).click();
}

test("the exhibit timer survives reload and uses the next server timestamp after scanning again", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("eis_active_session", "8");
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { value: () => new Promise(() => {}) });
  });
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { success: true, data: visitor } }));
  await page.route("**/api/v1/track/checkin", route => {
    const isSecond = route.request().postDataJSON().qrCodeIdentifier === "EXH-TWO";
    const id = isSecond ? 2 : 1;
    return route.fulfill({ json: { success: true, data: {
      interaction: { id: id + 50, startTime: isSecond ? "2026-12-10T01:12:00Z" : startTime },
      exhibit: { id, name: isSecond ? "Gajah" : "Harimau", zoneName: "Zona Hutan", description: "Kandang fixture" },
      learningContents: [], media: [],
    } } });
  });
  await scan(page, "EXH-ONE");
  await expect(page).toHaveURL(/\/exhibit\/1$/, { timeout: 15_000 });
  await expect(page.getByText("Check-in: 07.37 WIB")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Check-in: 07.37 WIB")).toBeVisible();
  await scan(page, "EXH-TWO");
  await expect(page).toHaveURL(/\/exhibit\/2$/, { timeout: 15_000 });
  await expect(page.getByText("Check-in: 08.12 WIB")).toBeVisible();
});

test("exhibit detail offers available media and keeps checkout recoverable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.addInitScript(() => {
    sessionStorage.setItem("eis_active_session", "8");
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { value: () => new Promise(() => {}) });
  });
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { success: true, data: visitor } }));
  await page.route("**/api/v1/sessions/current", route => route.fulfill({
    json: { success: true, data: { activeSession: null, latestCompletedSession: null } },
  }));
  await page.route("**/api/v1/track/checkin", route => route.fulfill({ json: { success: true, data: {
    interaction: { id: 51, startTime },
    exhibit: { id: 1, name: "Panda merah", zoneName: "Zona Hutan", imageUrl: "/images/home/red-panda.webp" },
    learningContents: [{ contentTitle: "Kenali panda merah", contentBody: "<p>Ia memanjat pohon untuk beristirahat.</p>" }],
    media: [{ id: 1, mediaType: "AUDIO", title: "Suara satwa", fileUrl: "/fixture-audio.mp3" }],
  } } }));
  await page.route("**/fixture-audio.mp3", route => route.fulfill({ contentType: "audio/mpeg", body: "" }));
  const mediaClicks: string[] = [];
  await page.route("**/api/v1/track/interact", route => {
    mediaClicks.push(route.request().postDataJSON().mediaType);
    return route.fulfill({ json: { success: true, data: {} } });
  });
  let checkoutReady = false;
  await page.route("**/api/v1/track/checkout", route => checkoutReady
    ? route.fulfill({ json: { success: true, data: {} } })
    : route.fulfill({ status: 503, json: { success: false, message: "Durasi belum tersimpan." } }));

  await scan(page, "EXH-ONE");
  await expect(page.getByRole("heading", { level: 1, name: "Panda merah" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kenali panda merah" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Video Belum tersedia" })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const audio = page.getByRole("button", { name: /^Audio/ });
  await page.getByRole("link", { name: "Kembali ke beranda" }).focus();
  await page.keyboard.press("Tab");
  await expect(audio).toBeFocused();
  await audio.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(audio).toBeFocused();
  await expect.poll(() => mediaClicks).toEqual(["AUDIO"]);

  await page.getByRole("button", { name: "Selesai di kandang" }).click();
  await expect(page.getByRole("contentinfo", { name: "Selesaikan kunjungan kandang" }).getByRole("alert"))
    .toContainText("Durasi belum tersimpan.");
  expect(await page.evaluate(() => sessionStorage.getItem("eis_current_interaction_id"))).toBe("51");
  checkoutReady = true;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page).toHaveURL(/\/home$/);
  expect(await page.evaluate(() => sessionStorage.getItem("eis_current_interaction_id"))).toBeNull();
});

test("the exhibit reading pairs the original material with a separate visual", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.addInitScript(() => {
    sessionStorage.setItem("eis_active_session", "8");
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { value: () => new Promise(() => {}) });
  });
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: { ...visitor, age: 15 } } }));
  await page.route("**/api/v1/track/checkin", route => {
    const tiger = route.request().postDataJSON().qrCodeIdentifier === "EXH-TIGER";
    const id = tiger ? 2 : 3;
    return route.fulfill({ json: { data: {
      interaction: { id: id + 50, startTime },
      exhibit: tiger
        ? { id, name: "Harimau Sumatra", imageUrl: "/images/welcome/tiger.webp" }
        : { id, name: "Panda merah", description: "Panda merah sering beristirahat di pohon." },
      learningContents: tiger ? [{
        contentTitle: "Mengenal Harimau Sumatra ? Remaja",
        contentBody: [
          "<p><em>Panthera tigris sumatrae</em></p>",
          "<p>Pola loreng menyamarkan tubuhnya di rerumputan.</p>",
          "<p>&nbsp;</p>",
          "<p><a href=\"https://sdzsafaripark.org/animals/sumatran-tiger\">Rujukan materi</a></p>",
          "<p>Foto oleh Ghouston melalui <a href=\"https://commons.wikimedia.org/wiki/File:Panthera-tigris-sumatrae-20070224-057.jpg\">Wikimedia Commons</a>, berlisensi <a href=\"https://creativecommons.org/publicdomain/zero/1.0/\">CC0 1.0</a>.</p>",
        ].join(""),
      }] : [],
      media: tiger ? [] : [{
        id: 1, mediaType: "IMAGE_INFOGRAPHIC", title: "Infografis panda merah", fileUrl: "/images/home/red-panda.webp",
      }],
    } } });
  });

  await scan(page, "EXH-TIGER");
  const illustration = page.getByRole("img", { name: /Ilustrasi Harimau Sumatra/ });
  await illustration.scrollIntoViewIfNeeded();
  await expect.poll(() => illustration.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const reading = page.getByRole("article", { name: "Mengenal Harimau Sumatra" });
  await expect(reading.getByText("Remaja (12-17 tahun)")).toBeVisible();
  await expect(reading.getByText("Panthera tigris sumatrae", { exact: true })).toBeVisible();
  await expect(reading.getByText("Pola loreng menyamarkan tubuhnya di rerumputan.")).toBeVisible();
  await expect(reading.getByText("Rujukan materi", { exact: true })).toHaveCount(0);
  await expect(reading.getByText(/Foto oleh Ghouston/)).toHaveCount(0);
  await expect(reading.getByText(/Ilustrasi SatwaGo/)).toHaveCount(0);
  const sources = page.getByText("Sumber dan kredit", { exact: true });
  await expect(page.getByText(/Foto oleh Ghouston/)).toBeHidden();
  await sources.click();
  await expect(page.getByRole("link", { name: "Rujukan materi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "CC0 1.0" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await scan(page, "EXH-PANDA");
  const otherReading = page.getByRole("article", { name: "Tentang Panda merah" });
  await expect(otherReading.getByRole("img", { name: "Infografis panda merah" })).toBeVisible();
  await expect(otherReading.getByText("Panda merah sering beristirahat di pohon.")).toBeVisible();
  await expect(illustration).toHaveCount(0);
  await expect(sources).toHaveCount(0);
});

test("camera permission recovery keeps the manual code and describes the failed check-in", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.addInitScript(() => {
    sessionStorage.setItem("eis_active_session", "8");
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")),
    });
  });
  await page.route("**/api/v1/track/checkin", route => route.fulfill({
    status: 404, json: { success: false, message: "Kode kandang tidak ditemukan." },
  }));

  await page.goto("/scan");
  await expect(page.getByRole("heading", { name: /kamera (belum bisa|tidak) diakses/i })).toBeVisible();
  await page.getByRole("button", { name: /input( kode)? manual/i }).click();
  const code = page.getByRole("textbox", { name: "Kode QR kandang" });
  await expect(code).toBeFocused();
  await code.fill("EXH-SALAH");
  await page.getByRole("button", { name: "Cari kandang" }).click();
  await expect(code).toHaveValue("EXH-SALAH");
  await expect(code).toHaveAttribute("aria-invalid", "true");
  await expect(code).toHaveAccessibleDescription(/Kode kandang tidak ditemukan\./);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await code.fill("EXH-BARU");
  await expect(code).not.toHaveAttribute("aria-invalid", "true");
});

test("visitor history loads a second page and keeps the total visits", async ({ page }) => {
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { success: true, data: visitor } }));
  await page.route("**/api/v1/analytics/eis/1?summary=true", route => route.fulfill({
    json: { success: true, data: { finalEisScore: null } },
  }));
  await page.route("**/api/v1/quizzes/retention-status?*", route => route.fulfill({ json: { success: true, data: [] } }));
  await page.route("**/api/v1/sessions/history?*", route => {
    const requestedPage = Number(new URL(route.request().url()).searchParams.get("page"));
    return route.fulfill({ json: { success: true, data: {
      totalCount: 21, page: requestedPage,
      items: [{ ...completedSession, id: requestedPage === 1 ? 21 : 1 }],
    } } });
  });
  await page.goto("/profile");
  await page.getByRole("button", { name: "Riwayat", exact: true }).click();
  await expect(page.getByText("Petualangan SatwaGo #21")).toBeVisible();
  await page.getByRole("button", { name: "Berikutnya" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Halaman 2 dari 2" })).toBeVisible();
  await expect(page.getByText("Petualangan SatwaGo #1", { exact: true })).toBeVisible();
});
