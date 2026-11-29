import { expect, test } from "@playwright/test";
import { API, AUTH_FILE, hasLogin, readToken } from "./helpers";

// Needs the backend running and a real account in .env.e2e (see .env.e2e.example).
test.skip(!hasLogin, "Set E2E_EMAIL and E2E_PASSWORD in .env.e2e");
test.use({ storageState: AUTH_FILE });

test("a draft is listed on the dashboard and can be published", async ({
    page,
    request,
}) => {
    const auth = { Authorization: `Bearer ${readToken()}` };
    const created = await request.post(`${API}/posts`, {
        headers: auth,
        data: {
            title: `E2E draft list ${Date.now()}`,
            content: "Written by the Playwright drafts test.",
            status: "draft",
        },
    });
    expect(created.status()).toBe(201);
    const post = (await created.json()).data;

    try {
        await page.goto("/dashboard");
        const drafts = page.locator("section", {
            has: page.getByRole("heading", { name: "Your drafts" }),
        });
        await drafts.getByRole("link", { name: post.title }).first().click();
        await expect(page).toHaveURL(`/blog/${post.slug}`);

        const publish = page.waitForResponse(
            (r) =>
                r.request().method() === "PATCH" &&
                r.url() === `${API}/posts/${post.id}`,
        );
        await page.getByRole("button", { name: "Publish" }).click();
        const res = await publish;
        expect(res.request().postDataJSON()).toEqual({ status: "published" });
        expect(res.status()).toBe(200);

        // Gone from drafts, now with the published posts.
        await page.goto("/dashboard");
        const published = page.locator("section", {
            has: page.getByRole("heading", { name: "Your published posts" }),
        });
        await expect(published.getByText(post.title).first()).toBeVisible();
        await expect(drafts.getByText(post.title)).toHaveCount(0);
    } finally {
        await request.delete(`${API}/posts/${post.id}`, { headers: auth });
    }
});
