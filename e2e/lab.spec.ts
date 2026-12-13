import { expect, test } from "@playwright/test";

const exhibit = {
  id: 2,
  name: "Harimau Sumatra",
  zoneName: "Hutan Sumatra",
  imageUrl: "/images/welcome/tiger.webp",
};
const gameBase = { exhibitId: exhibit.id, ageCategory: "ALL", version: 3 };
const picture = {
  ...gameBase,
  id: 11,
  gameType: "PICTURE_CHOICE",
  title: "Kenali belang harimau",
  gameConfig: {
    question: "Satwa mana yang memiliki belang?",
    options: [
      { id: "tiger", label: "Harimau", imageUrl: "/images/welcome/tiger.webp", isCorrect: true },
      { id: "frog", label: "Katak", imageUrl: "/images/welcome/frog.webp", isCorrect: false },
    ],
  },
};
const matching = {
  ...gameBase,
  id: 12,
  gameType: "MATCHING",
  title: "Cocokkan satwa dan tempatnya ? Harimau Sumatra",
  gameConfig: {
    pairs: [
      { id: "one", threat: "Harimau", solution: "Hutan" },
      { id: "two", threat: "Katak", solution: "Kolam" },
    ],
  },
};
const drag = {
  ...gameBase,
  id: 13,
  gameType: "DRAG_DROP",
  title: "Isi keranjang makanan",
  gameConfig: {
    target: { label: "Keranjang", imageUrl: "" },
    items: [
      { id: "one", label: "Daging", imageUrl: "", isCorrect: true },
      { id: "two", label: "Ikan", imageUrl: "", isCorrect: true },
      { id: "three", label: "Batu", imageUrl: "", isCorrect: false },
    ],
  },
};

test.beforeEach(async ({ context, page, baseURL }) => {
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "VISITOR", url: baseURL! },
  ]);
  await page.addInitScript((fixture) => {
    localStorage.setItem("eis_token", "fixture-jwt");
    sessionStorage.setItem("eis_active_session", "8");
    sessionStorage.setItem("eis_current_exhibit", JSON.stringify(fixture));
    sessionStorage.setItem("eis_current_interaction_id", "51");
  }, exhibit);
  await page.route("**/api/v1/users/profile", route => route.fulfill({ json: { data: { age: 13 } } }));
  await page.route("**/api/v1/track/interact", route => route.fulfill({ json: { data: {} } }));
  await page.route("**/api/v1/track/lab-games?*", route => route.fulfill({ json: { data: [picture, matching, drag] } }));
});

test("picture lab opens from the exhibit and retries the same score before replay", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const saves: { roundId: string; answers: string[] }[] = [];
  await page.route("**/api/v1/track/lab-log", route => {
    saves.push(route.request().postDataJSON());
    return saves.length === 1
      ? route.fulfill({ status: 503, json: { message: "Belum tersedia" } })
      : route.fulfill({ json: { data: { id: 1, scoreAchieved: 1 } } });
  });
  await page.goto("/exhibit/2");
  await page.getByRole("button", { name: "Lab interaktif" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Kenali belang harimau/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: picture.title })).toBeVisible();
  const arena = page.getByRole("region", { name: "Arena permainan" });
  await arena.getByRole("button", { name: "Katak", exact: true }).press("Enter");
  await expect(arena.getByRole("status")).toContainText("Katak belum tepat");
  await arena.getByRole("button", { name: "Harimau", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Permainan selesai" })).toBeFocused();
  await expect(page.getByText("Skor belum dapat disimpan.")).toBeVisible();
  await page.getByRole("button", { name: "Coba simpan lagi" }).click();
  await expect(page.getByText("Skor tersimpan.")).toBeVisible();
  expect(saves).toHaveLength(2);
  expect(saves[1]).toEqual(saves[0]);
  expect(saves[0].answers).toEqual(["tiger"]);
  await page.getByRole("button", { name: "Main lagi" }).click();
  await expect(page.getByRole("heading", { level: 1, name: picture.title })).toBeFocused();
  await arena.getByRole("button", { name: "Harimau", exact: true }).click();
  await expect.poll(() => saves.length).toBe(3);
  expect(saves[2].roundId).not.toBe(saves[0].roundId);
  await page.getByRole("button", { name: "Ke kandang", exact: true }).click();
  await expect(page).toHaveURL(/\/exhibit\/2$/);
});

test("matching lab keeps progress and feedback available with the keyboard", async ({ page }) => {
  await page.route("**/api/v1/track/lab-log", route => route.fulfill({ json: { data: { id: 1, scoreAchieved: 2 } } }));
  await page.goto("/exhibit/2/lab?gameId=12");
  await expect(page.getByRole("heading", { level: 1, name: "Cocokkan satwa dan tempatnya", exact: true })).toBeVisible();
  const arena = page.getByRole("region", { name: "Arena permainan" });
  await arena.getByRole("button", { name: "Harimau", exact: true }).press("Enter");
  await arena.getByRole("button", { name: "Kolam", exact: true }).press("Enter");
  await expect(arena.getByRole("status")).toContainText("Belum cocok");
  await arena.getByRole("button", { name: "Hutan", exact: true }).press("Enter");
  await arena.getByRole("button", { name: "Harimau", exact: true }).press("Enter");
  await expect(arena.getByRole("progressbar")).toHaveAttribute("value", "1");
  await arena.getByRole("button", { name: "Katak", exact: true }).press("Enter");
  await arena.getByRole("button", { name: "Kolam", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Permainan selesai" })).toBeFocused();
  await expect(page.getByText("2 dari 2 pasangan cocok")).toBeVisible();
});

test("drag lab supports selection as well as pointer dragging", async ({ page }) => {
  let answers: string[] = [];
  await page.route("**/api/v1/track/lab-log", route => {
    answers = route.request().postDataJSON().answers;
    return route.fulfill({ json: { data: { id: 1, scoreAchieved: 2 } } });
  });
  await page.goto("/exhibit/2/lab?gameId=13");
  const arena = page.getByRole("region", { name: "Arena permainan" });
  const target = arena.getByRole("button", { name: "Tempatkan item di Keranjang" });
  await arena.getByRole("button", { name: "Batu" }).press("Enter");
  await expect(target).toBeFocused();
  await target.press("Enter");
  await expect(arena.getByRole("status")).toContainText("Batu belum tepat");
  await arena.getByRole("button", { name: "Daging" }).click();
  await target.click();
  await expect(arena.getByRole("progressbar")).toHaveAttribute("value", "1");
  await arena.getByRole("button", { name: "Ikan" }).dragTo(target);
  await expect(page.getByText("2 dari 2 item tepat")).toBeVisible();
  await expect.poll(() => answers).toEqual(["one", "two"]);
});

test("lab shows a retry for a failed load and a way back when a game is unavailable", async ({ page }) => {
  let retry = false;
  await page.route("**/api/v1/track/lab-games?*", route => retry
    ? route.fulfill({ json: { data: [] } })
    : route.fulfill({ status: 503, json: { message: "Belum tersedia" } }));
  await page.goto("/exhibit/2/lab?gameId=99");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Permainan belum bisa dimuat");
  retry = true;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("heading", { name: "Permainan ini sudah tidak tersedia" })).toBeVisible();
  await page.getByRole("button", { name: "Kembali ke kandang", exact: true }).last().click();
  await expect(page).toHaveURL(/\/exhibit\/2$/);
});
