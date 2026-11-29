import { existsSync, readFileSync } from "node:fs";

export const API =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:9000/v1";

/** Saved by auth.setup.ts; also a Playwright storageState (gitignored). */
export const AUTH_FILE = "playwright/.auth/user.json";

export const hasLogin = !!process.env.E2E_EMAIL && !!process.env.E2E_PASSWORD;

/** The logged-in test user's token, for calling the API directly in tests. */
export function readToken(): string {
    if (!existsSync(AUTH_FILE)) throw new Error("Run the auth setup first");
    const state = JSON.parse(readFileSync(AUTH_FILE, "utf8"));
    return state.origins[0].localStorage[0].value;
}
