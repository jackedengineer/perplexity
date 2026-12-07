import { eq, sql } from "drizzle-orm";
import { test, expect } from "@playwright/test";
import { identityFixture } from "./identity-fixture";
import { createNeonFixture } from "../live/admission-fixture";
import * as schema from "@/db/schema";

test("a signed-in tab left open makes no requests, and catches up when the person returns", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "Timer behaviour doesn't depend on the viewport.");
  const identity = await identityFixture(context), f = createNeonFixture();
  try {
    const [profile] = await f.owner.insert(schema.appUsers).values({ authSubject: identity.id }).returning();
    await f.owner.execute(sql`SELECT ensure_free_credits(${profile.id}::uuid)`);
    const window = { startsAt: new Date(Date.now() - 86400000), endsAt: new Date(Date.now() + 86400000) };
    await f.owner.insert(schema.operatorUsageBuckets).values((["DAY", "PERIOD"] as const).map(kind => ({ budgetKey: process.env.T11_TEST_BUDGET_KEY!, kind, ...window, providerLimitMicroUsd: 1000000n }))).onConflictDoNothing();
    await page.clock.install();
    const paths: string[] = [];
    page.on("request", request => { const { pathname } = new URL(request.url()); if (pathname.startsWith("/api/")) paths.push(pathname); });
    await page.goto("/workspace");
    await expect.poll(() => paths.includes("/api/models")).toBe(true);
    await expect(page.getByText(/credits left today/u)).toBeVisible();
    await page.waitForTimeout(1500);
    paths.length = 0;
    await page.clock.runFor(60 * 60_000);
    await page.waitForTimeout(1500);
    expect(paths).toEqual([]);
    await page.evaluate(() => globalThis.dispatchEvent(new Event("focus")));
    await expect.poll(() => paths.includes("/api/models") && paths.some(path => path.startsWith("/api/auth/"))).toBe(true);
  } finally {
    await identity.cleanup();
    await f.owner.delete(schema.operatorUsageBuckets).where(eq(schema.operatorUsageBuckets.budgetKey, process.env.T11_TEST_BUDGET_KEY!));
  }
});
