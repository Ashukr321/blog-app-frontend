import { expect, test } from "@playwright/test";

// Guest flows that don't depend on what's in the database.

test("home page shows the feed section", async ({ page }) => {
    await page.goto("/");
    await expect(
        page.getByRole("heading", { name: "Latest posts" }),
    ).toBeVisible();
    await expect(
        page.getByRole("banner").getByRole("link", { name: "Sign in" }),
    ).toBeVisible();
});

test("login form validates empty input", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByLabel("Email")).toHaveAttribute(
        "aria-invalid",
        "true",
    );
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
        "aria-invalid",
        "true",
    );
});

test("guests are sent from the dashboard to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
});
