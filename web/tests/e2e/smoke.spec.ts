import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("CHEX web smoke @smoke", () => {
  test("dashboard renders with accessible landmarks", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("heading", { name: process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? "Will Anna make the noon review?" : "Gateway reference", level: 1 })).toBeVisible();
    await expect(page.locator("#main-content")).toBeVisible();
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      await expect(page.getByRole("region", { name: "Guided walkthrough", exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Start guided walkthrough", exact: true })).toHaveCount(0);
    }

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });

  test("patient lookup page is reachable", async ({ page }) => {
    await page.goto("./patients/");
    await expect(page.getByRole("heading", { name: "Patient access", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Check access", exact: true })).toBeVisible();
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      await expect(page.getByRole("region", { name: "Guided walkthrough", exact: true })).toHaveCount(0);
    }
  });
});

if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
  for (const width of [360, 1280]) {
    test("gateway checks and task maturity are discoverable at " + width + " @smoke", async ({ page }) => {
      await page.setViewportSize({ width, height: 840 });
      const calls: string[] = [];
      await page.route("**/api/**", async route => {
        const path = new URL(route.request().url()).pathname;
        calls.push(route.request().method() + " " + path);
        if (path === "/api/health") return route.fulfill({ json: { status: "ok", service: "gateway" } });
        if (path === "/api/v1/fhir/metadata" && calls.length === 2) {
          return route.fulfill({ json: { resourceType: "CapabilityStatement", fhirVersion: "4.0.1", status: "draft" } });
        }
        return route.fulfill({ status: 503, body: "unavailable" });
      });
      await page.goto("./");
      const checks = page.getByRole("region", { name: "Read-only service checks" });
      await expect(checks.getByText("Not checked")).toHaveCount(2);
      expect(calls).toEqual([]);
      await checks.getByRole("button", { name: "Check gateway health" }).press("Enter");
      await expect(checks).toContainText("Gateway responded · HTTP 200");
      const metadata = checks.getByRole("button", { name: "Read US FHIR metadata" });
      await metadata.click();
      await expect(checks).toContainText("FHIR 4.0.1 · Draft or experimental");
      await metadata.click();
      await expect(checks).toContainText("HTTP 503");
      await expect(checks).not.toContainText("FHIR 4.0.1");
      expect(calls).toEqual(["GET /api/health", "GET /api/v1/fhir/metadata", "GET /api/v1/fhir/metadata"]);
      await expect(page.getByText("Partial FHIR coverage")).toBeVisible();
      const nav = page.getByRole("navigation", { name: "Gateway tasks" });
      await expect(nav).toContainText("Admin write");
      await expect(nav).toContainText("Fixed-output stub");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      for (const [label, heading] of [
        ["Resolve an identifier", "Identity matching"], ["Open patient access", "Patient access"],
        ["Manage consent", "Consent management"], ["Inspect AI oversight", "AI oversight"],
        ["Review activity limits", "Activity"],
      ]) {
        await nav.getByRole("link", { name: label }).click();
        await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
        if (heading === "Consent management") await expect(page.getByLabel("Administrator token")).toBeVisible();
        await page.goBack();
        await expect(nav).toBeVisible();
      }
      expect(calls).toHaveLength(3);
    });
  }
}
