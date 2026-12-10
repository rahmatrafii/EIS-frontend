import { expect, test, type Page } from "@playwright/test";

const startTime = "2026-12-10T00:37:00Z";
const visitor = { id: 1, name: "Pengunjung Fixture", role: "VISITOR", age: 24, ageCategory: "ADULT" };
const activeSession = {
  id: 8, userId: visitor.id, visitDate: startTime, checkInAt: startTime, isCompleted: false,
  quizAttempts: [{ finalScore: 70, quiz: { quizType: "PRE_ZOO" } }],
};
const completedSession = { ...activeSession, id: 7, isCompleted: true, checkOutAt: startTime };

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await context.addInitScript(() => {
    if (sessionStorage.getItem("fixture_seeded")) return;
    sessionStorage.setItem("fixture_seeded", "1");
    localStorage.setItem("eis_token", "fixture-jwt");
  });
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
  await expect(page.getByText("Check-in: 07.37 WIB")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Check-in: 07.37 WIB")).toBeVisible();
  await scan(page, "EXH-TWO");
  await expect(page.getByText("Check-in: 08.12 WIB")).toBeVisible();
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
  await expect(page.getByText("Petualangan ZOO #21")).toBeVisible();
  await page.getByRole("button", { name: "Berikutnya" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Halaman 2 dari 2" })).toBeVisible();
  await expect(page.getByText("Petualangan ZOO #1", { exact: true })).toBeVisible();
});
