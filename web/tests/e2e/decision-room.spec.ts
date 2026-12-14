import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function audit(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const report = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(report.violations).toEqual([]);
}

if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
  for (const width of [360, 1280]) {
    test("disclosure queue narrows field release without inflating task completion at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      const api: string[] = [];
      page.on("request", req => { if (/\/api\/|\/v1\//.test(req.url())) api.push(req.url()); });
      await page.goto("./");
      const result = page.getByRole("status");
      await expect(result).toContainText("0 fields prepared · 3 packets held");
      await page.getByRole("button", { name: "Check each request" }).press("Enter");
      await expect(result).toContainText("3 fields prepared · 2 packets held");
      await expect(page.getByText("Region blocks access")).toBeVisible();
      await page.getByRole("button", { name: "Narrow the US extract" }).press("Enter");
      await expect(result).toContainText("1 of 3 tasks supported");
      await expect(result).toContainText("5 fields prepared · 1 packet held");
      await expect(page.getByText("ID match only")).toBeVisible();
      await expect(page.getByText("Name withheld").last()).toBeVisible();
      await audit(page);
      await page.getByRole("button", { name: "Replay research withdrawal" }).press("Space");
      await expect(result).toContainText("0 of 3 tasks supported");
      await expect(result).toContainText("2 fields prepared · 2 packets held");
      await page.getByRole("link", { name: "Trace DX-104" }).click();
      await expect(page).toHaveURL(/#technical\/derivative\/granted\/fields\/selected\/plan-identifiers$/);
      await page.getByRole("button", { name: "Stage field preview" }).click();
      expect(Object.keys(JSON.parse(await page.getByLabel("Staged JSON").innerText())).sort()).toEqual(["id", "resourceType"]);
      expect(api).toEqual([]);
    });
    test("a later denial cannot clear a withdrawal inquiry at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      await page.goto("./#operator");
      const status = page.getByRole("status");
      await page.getByRole("button", { name: "Report the denial" }).press("Space");
      await expect(status).toContainText("Keep the inquiry open");
      await page.getByRole("link", { name: "Skip to main content" }).press("Enter");
      await expect(page).toHaveURL(/#operator$/);
      await expect(page.locator("#main-content")).toBeFocused();
      await audit(page);
      await page.getByRole("button", { name: "Reveal earlier responses" }).click();
      await expect(status).not.toContainText("Keep the inquiry open");
      await expect(page.getByRole("list", { name: "Event timeline" })).toContainText("3 fields returned");
      await page.getByRole("button", { name: "Report the denial" }).click();
      await expect(status).toContainText("Flag the earlier disclosure");
      await page.getByRole("button", { name: "Flag a permitted read" }).click();
      await expect(status).toContainText("Open an investigation");
      await expect(status).toContainText("09:08 denial does not undo");
      await audit(page);
      await page.getByRole("link", { name: "Trace this report" }).click();
      await expect(page).toHaveURL(/#operator-guide\/d\/escalate\/gateway$/);
      await expect(page.getByText(/HTTP 200 · allowed/)).toBeVisible();
    });
  }
} else {
  test("gateway mode ignores the operator exercise @smoke", async ({ page }) => {
    await page.goto("./#operator");
    await expect(page.getByRole("heading", { name: "Gateway reference" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Show full shift" })).toHaveCount(0);
  });
}
