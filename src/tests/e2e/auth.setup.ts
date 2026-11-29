import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test as setup } from "@playwright/test";
import { API, AUTH_FILE, readToken } from "./helpers";

// The API allows only 5 logins per 15 min per IP, so log in once and reuse the
// token (valid 1h) across tests and runs until it's close to expiring.
setup("log in once", async ({ request, baseURL }) => {
    const email = process.env.E2E_EMAIL;
    const password = process.env.E2E_PASSWORD;
    setup.skip(
        !email || !password,
        "Set E2E_EMAIL and E2E_PASSWORD in .env.e2e",
    );

    if (existsSync(AUTH_FILE)) {
        const saved = JSON.parse(readFileSync(AUTH_FILE, "utf8"));
        // Reuse only if it won't expire mid-run and still belongs to a real account.
        const me = await request.get(`${API}/me/profile`, {
            headers: { Authorization: `Bearer ${readToken()}` },
        });
        if (saved.expiresAt - Date.now() > 10 * 60 * 1000 && me.ok()) return;
    }

    const res = await request.post(`${API}/auth/login`, {
        data: { email, password },
    });
    expect(res.status(), await res.text()).toBe(200);
    const { accessToken, expiresIn } = (await res.json()).data;

    mkdirSync(dirname(AUTH_FILE), { recursive: true });
    writeFileSync(
        AUTH_FILE,
        JSON.stringify({
            expiresAt: Date.now() + expiresIn * 1000,
            cookies: [],
            origins: [
                {
                    origin: new URL(baseURL!).origin,
                    localStorage: [
                        { name: "blog.accessToken", value: accessToken },
                    ],
                },
            ],
        }),
    );
    expect(readToken()).toBe(accessToken);
});
