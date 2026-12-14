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

for (const width of [360, 1280]) {
  test("workspace controls stay distinct and navigation reaches current cases at " + width + " @smoke", async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    for (const route of ["identity", "patients", "consent", "ai-triage"]) {
      await page.goto("./" + route + "/");
      await expect(page.locator("main select").first()).toBeVisible();
      const controls = page.locator("main select, main input:not([type=radio]), main button").filter({ visible: true });
      const ratios = await controls.evaluateAll(nodes => {
        const luminance = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).reduce((sum, value, index) => {
          const channel = Number(value) / 255;
          return sum + [0.2126, 0.7152, 0.0722][index] *
            (channel < 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
        }, 0);
        const results: number[] = [];
        for (const node of nodes) {
          if (node.tagName === "BUTTON" && !["EU example", "US example"].includes(node.textContent ?? "")) continue;
          const style = getComputedStyle(node);
          const edge = luminance(style.borderTopColor);
          const fill = luminance(style.backgroundColor);
          results.push(parseFloat(style.borderTopWidth) ? (Math.max(edge, fill) + .05) / (Math.min(edge, fill) + .05) : 0);
        }
        return results;
      });
      expect(ratios.length).toBeGreaterThanOrEqual(route === "identity" ? 4 : 2);
      expect(Math.min(...ratios)).toBeGreaterThanOrEqual(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    if (width === 1280) {
      await expect(page.getByRole("link", { name: "Explore both cases" })).toHaveAttribute("href", "https://github.com/SafetyMP/Healthcare-Data-Exchange#business-demos");
    }
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
      await page.getByRole("link", { name: "Return to case" }).click();
      await expect(page.getByRole("heading", { name: "Will Anna make the noon review?" })).toBeVisible();
    }
  });
}
