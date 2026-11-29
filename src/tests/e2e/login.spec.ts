import { expect, test } from "@playwright/test";

// Needs the backend running and a real account in .env.e2e (see .env.e2e.example).
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.skip(!email || !password, "Set E2E_EMAIL and E2E_PASSWORD in .env.e2e");

test("user can log in and log out", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password", { exact: true }).fill(password!);
    await page.getByRole("button", { name: "Sign in" }).click();

    // Signed in: back on the home page with the account menu instead of "Sign in".
    await expect(page).toHaveURL("/");
    const header = page.getByRole("banner");
    const account = header.getByRole("button", { name: "Account menu" });
    await expect(account).toBeVisible();
    await expect(header.getByRole("link", { name: "Sign in" })).toHaveCount(0);

    // A login-only page now opens instead of redirecting to /login.
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /^Hi, / })).toBeVisible();

    await account.click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("wrong password shows an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page
        .getByLabel("Password", { exact: true })
        .fill(`${password}-wrong`);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.locator("form").getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
});
