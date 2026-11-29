import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Test login (E2E_EMAIL / E2E_PASSWORD) lives in the gitignored .env.e2e.
if (existsSync(".env.e2e")) process.loadEnvFile(".env.e2e");

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
    testDir: "./src/tests/e2e",
    // One at a time: the API rate-limits per user (30/min) and per IP (100/15 min).
    workers: 1,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: [["list"], ["html", { open: "never" }]],
    use: {
        baseURL,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
    },
    projects: [
        // Logs in once and saves the token for tests that need a signed-in user.
        { name: "setup", testMatch: /auth\.setup\.ts/ },
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
            dependencies: ["setup"],
        },
        {
            name: "mobile-chrome",
            use: { ...devices["Pixel 7"] },
            dependencies: ["setup"],
            // The real login form uses up the API's 5-per-15-min login limit; test it once.
            testIgnore: /login\.spec\.ts/,
        },
    ],
    // Reuses the dev server you already have running; starts one otherwise.
    // The API (NEXT_PUBLIC_API_URL) is not started here: run the backend yourself.
    webServer: {
        command: "npm run dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
