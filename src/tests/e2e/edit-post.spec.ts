import { expect, test } from "@playwright/test";
import { API, AUTH_FILE, hasLogin, readToken } from "./helpers";

// Needs the backend running and a real account in .env.e2e (see .env.e2e.example).
// Creates its own draft through the API and deletes it afterwards.
test.skip(!hasLogin, "Set E2E_EMAIL and E2E_PASSWORD in .env.e2e");
test.use({ storageState: AUTH_FILE });

test("editing a post sends PATCH /posts/:id and saves it", async ({
    page,
    request,
}) => {
    const token = readToken();
    const auth = { Authorization: `Bearer ${token}` };

    const created = await request.post(`${API}/posts`, {
        headers: auth,
        data: {
            title: `E2E draft ${Date.now()}`,
            content: "Written by the Playwright edit test.",
            status: "draft",
        },
    });
    expect(created.status()).toBe(201);
    const post = (await created.json()).data;
    const newTitle = `${post.title} (edited)`;

    try {
        await page.goto(`/edit/${post.slug}`);
        await page.getByPlaceholder("Title", { exact: true }).fill(newTitle);

        const patch = page.waitForResponse(
            (r) => r.request().method() === "PATCH",
        );
        await page.getByRole("button", { name: "Save draft" }).click();
        const res = await patch;

        // The right endpoint, the right body, and a real answer from the API.
        expect(res.url()).toBe(`${API}/posts/${post.id}`);
        expect(res.request().headers()["authorization"]).toBe(
            `Bearer ${token}`,
        );
        expect(res.request().postDataJSON()).toMatchObject({
            title: newTitle,
            status: "draft",
        });
        expect(res.status()).toBe(200);
        expect((await res.json()).data.title).toBe(newTitle);

        await expect(page).toHaveURL(`/blog/${post.slug}`);
        await expect(
            page.getByRole("heading", { name: newTitle }),
        ).toBeVisible();
    } finally {
        await request.delete(`${API}/posts/${post.id}`, { headers: auth });
    }
});
