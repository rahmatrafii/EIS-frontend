import { expect, test, type Page } from "@playwright/test";

async function recordPageTransitions(page: Page) {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const animation = animate.call(this, keyframes, options);
      if (animation.id === "route-enter") {
        const previous = document.body.dataset.routeTransitions ?? "";
        const area = this.getAttribute("data-route-content") === "admin" ? "admin" : "page";
        document.body.dataset.routeTransitions = previous + `${location.pathname}:${area} `;
      }
      return animation;
    };
  });
}

async function recordAuthEntrances(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("animationstart", (event) => {
      if (!(event.target instanceof HTMLElement) || !/auth-(content|step)-enter$/.test(event.animationName)) return;
      const title = event.target.querySelector("h1")?.textContent;
      const previous = document.body.dataset.authEntrances ?? "";
      document.body.dataset.authEntrances = `${previous}${title};`;
    });
  });
}

test("page transitions run once on navigation and browser back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await recordPageTransitions(page);
  await page.goto("/welcome");
  await page.getByRole("link", { name: "Masuk ke akun" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator("body")).toHaveAttribute("data-route-transitions", "/login:page ");

  await page.evaluate(() => history.replaceState(null, "", "?source=welcome"));
  await page.goBack();
  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.locator("body")).toHaveAttribute("data-route-transitions", "/login:page /welcome:page ");
});

test("the admin page changes without animating or resetting its sidebar", async ({ page, context, baseURL }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await recordPageTransitions(page);
  await context.addCookies([
    { name: "eis_auth", value: "1", url: baseURL! },
    { name: "eis_role", value: "ADMIN", url: baseURL! },
  ]);
  await page.addInitScript(() => localStorage.setItem("eis_token", "fixture-admin-jwt"));
  await page.route("**/api/v1/**", route => route.fulfill({ status: 503, json: { success: false } }));
  await page.route("**/api/v1/users/profile", route => route.fulfill({
    json: { success: true, data: { id: 1, name: "Admin Uji", email: "admin@example.com", role: "ADMIN" } },
  }));

  await page.goto("/admin/dashboard");
  const sidebar = page.getByRole("navigation", { name: "Navigasi admin" });
  await sidebar.getByRole("button", { name: "Collapse Sidebar" }).click();
  await sidebar.getByRole("link", { name: "Exhibits" }).click();
  await expect(page).toHaveURL(/\/admin\/exhibits$/);
  await expect(page.locator("body")).toHaveAttribute("data-route-transitions", "/admin/exhibits:admin ");
  await expect(sidebar.getByRole("button", { name: "Expand Sidebar" })).toBeVisible();
});

test("reduced motion leaves page navigation immediate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await recordPageTransitions(page);
  await page.goto("/welcome");
  await page.getByRole("link", { name: "Daftar akun" }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-route-transitions");
});

test("auth content animates on direct entry, navigation and the login code step", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await recordAuthEntrances(page);
  await page.route("**/users/request-otp", route => route.fulfill({ json: { data: {} } }));

  await page.goto("/register");
  await expect(page.locator("body")).toHaveAttribute("data-auth-entrances", "Daftar akun;");
  await page.getByRole("link", { name: "Masuk", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-auth-entrances", "Daftar akun;Masuk ke akun;");

  const email = page.getByRole("textbox", { name: "Email yang terdaftar" });
  await email.fill("pengunjung@example.com");
  await page.getByRole("button", { name: "Kirim kode masuk" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-auth-entrances", "Daftar akun;Masuk ke akun;Verifikasi email;");
  await page.getByRole("button", { name: "Ubah email" }).click();
  await expect(email).toHaveValue("pengunjung@example.com");
});

test("registration verification animates once and keeps the code visible with reduced motion", async ({ page }) => {
  await recordAuthEntrances(page);
  await page.addInitScript(() => sessionStorage.setItem("email", "pengunjung@example.com"));

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/verify-otp");
  await expect(page.locator("body")).toHaveAttribute("data-auth-entrances", "Verifikasi email;");
  await expect(page.getByText("pengunjung@example.com", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Kembali" })).toHaveAttribute("href", "/register");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const heading = page.getByRole("heading", { name: "Verifikasi email", exact: true });
  await expect(heading).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Digit kode OTP 1" })).toBeFocused();
  await expect(heading.locator("../..")).toHaveCSS("animation-name", "none");
  await expect(page.locator("body")).not.toHaveAttribute("data-auth-entrances");
});
