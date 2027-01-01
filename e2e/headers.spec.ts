import { expect, test, type Page } from "@playwright/test";

/**
 * The security headers, and the content policy among them.
 *
 * The policy is sent report-only, so a page that breaks it keeps working and
 * nothing else in the suite would notice. One page of each kind is loaded
 * here and has to finish without the browser reporting a violation. A failure
 * names the host: add it to the policy in `next.config.ts` if it belongs.
 */

const PAGES = [
  "/",
  "/blog",
  "/blog/hiero-consensus-specifications",
  "/issues",
  "/tsc",
  "/heroes",
  "/hacktoberfest",
  "/no-such-page",
];

/**
 * Collects what the browser reports against the policy.
 *
 * A violation is reported when a request is made, not when it is answered, so
 * requests to other hosts are dropped: the test does not depend on them being
 * up.
 */
async function watchPolicy(page: Page, baseURL: string): Promise<string[]> {
  const violations: string[] = [];
  const { origin } = new URL(baseURL);

  await page.exposeFunction("recordViolation", (violation: string) => {
    violations.push(violation);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", event => {
      (
        window as unknown as { recordViolation(violation: string): void }
      ).recordViolation(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  await page.route(
    url => url.protocol.startsWith("http") && url.origin !== origin,
    route => route.abort(),
  );

  return violations;
}

test("responses carry the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();

  expect(headers["x-powered-by"]).toBeUndefined();
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["content-security-policy-report-only"]).toContain(
    "default-src 'self'",
  );
});

/** Without this, the page tests below would pass if reporting ever stopped. */
test("a request outside the policy is reported", async ({ page, baseURL }) => {
  const violations = await watchPolicy(page, baseURL!);

  await page.goto("/");
  await page.evaluate(() => fetch("https://example.com/").catch(() => {}));

  await expect
    .poll(() => violations)
    .toContain("connect-src https://example.com/");
});

for (const path of PAGES) {
  test(`${path} stays inside the content policy`, async ({ page, baseURL }) => {
    const violations = await watchPolicy(page, baseURL!);

    await page.goto(path);

    // Images load lazily, so the whole page has to pass through the viewport.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    });
    await page.waitForLoadState("networkidle");

    expect(violations).toEqual([]);
  });
}
