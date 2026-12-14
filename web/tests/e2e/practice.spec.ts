import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") for (const width of [360, 1280]) {
  for (const key of ["exchange", "policy"]) {
    test(key + " practice is isolated, keyboard accessible and reversible at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      await page.goto(key === "exchange" ? "./" : "./#operator");
      const practice = page.locator("[data-practice=" + key + "]");
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      await expect(practice).toHaveCount(0);
      const state = page.getByRole("status");
      const original = await state.innerText();
      const storage = () => page.evaluate(() => JSON.stringify(window.sessionStorage));
      const before = await storage();
      const calls: string[] = [];
      page.on("request", req => {
        if (["fetch", "xhr"].includes(req.resourceType())) calls.push(req.url());
      });
      await button("Technical").press("Enter");
      await expect(practice).toBeVisible();
      if (key === "exchange") {
        const pick = practice.getByLabel(/Lookup example/);
        await pick.selectOption("4");
        await button("Resolve identity").press("Enter");
        await expect(practice).toContainText("404");
        await expect(button("Read record")).toBeDisabled();
        await pick.selectOption("0");
        await button("Resolve identity").press("Enter");
        await button("Read record").press("Enter");
        await expect(practice).toContainText("403 · Revoked");
        await button("Grant consent").press("Enter");
        await button("Repeat read").press("Enter");
        await expect(practice).toContainText("After · 200 · Granted · id, resourceType, name, birthDate, gender");
        await button("Revoke consent").press("Enter");
        await button("Repeat read").press("Enter");
        await expect(practice).toContainText("After · 403 · Revoked");
        await practice.getByLabel(/Caller profile/).selectOption("us-clinician");
        await practice.getByLabel("Use of record").selectOption("derivative");
        await button("Read record").press("Enter");
        await expect(practice.getByText("Before · 200 · Granted · id, resourceType", { exact: true })).toBeVisible();
        await button("Try oversight stub").press("Enter");
        await expect(practice).toContainText("pending_human_oversight");
        await button("Reset access practice").press("Enter");
        await expect(practice).toContainText("Activity · 0");
        await button("Resolve identity").press("Enter");
      } else {
        const bundle = practice.getByLabel("Bundle variant");
        const consent = practice.getByLabel("Consent data");
        const route = practice.getByLabel(/Home → requester/);
        const xp = practice.getByLabel(/Exchange code/);
        await expect(practice).toContainText("Refuse · residency_denied");
        for (const [variant, reason] of [["roots", "Only the chex root"], ["short", "40-character"], ["unknown", "outside this snapshot"],
          ["rename", "Missing authz.rego"], ["bytes", "SHA-256 differs"], ["extra", "inventory differs"]]) {
          await bundle.selectOption(variant);
          await expect(practice).toContainText(reason);
          await expect(route).toBeDisabled();
          await expect(practice).toContainText("Replay paused");
        }
        await bundle.selectOption("clean");
        await route.selectOption("eu-home/us-visiting/true");
        await expect(practice).toContainText("Allow · cross_bloc_derivative");
        await expect(practice).toContainText("2 fields · id, resourceType");
        await expect(practice).not.toContainText("residency_denied");
        await xp.selectOption("unrecognized");
        await expect(practice).toContainText("Refuse · xp_denied");
        await consent.selectOption("string");
        await expect(practice).toContainText("Refuse · consent_required");
        await consent.selectOption("granted");
        await xp.selectOption("missing");
        await practice.getByLabel("Request purpose").selectOption("research");
        await expect(practice).toContainText("Refuse · residency_denied");
        await route.selectOption("eu-home/eu-visiting/false");
        await expect(practice).toContainText("5 fields · id, resourceType, name, birthDate, gender");
        await button("Reset policy practice").press("Enter");
        await expect(practice).toContainText("Refuse · residency_denied");
        await bundle.selectOption("roots");
      }
      for (const source of await practice.getByRole("link").all()) {
        await expect(source).toHaveAttribute("href", /^https:\/\/github\.com\/SafetyMP\/(Healthcare-Data-Exchange|healthcare-policy)\/blob\/main\/.+/);
        await expect(source).toHaveAttribute("rel", "noopener noreferrer");
      }
      expect((await new AxeBuilder({ page }).include("[data-practice]").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
      await button("Back to my decision").press("Enter");
      await expect(practice).toHaveCount(0);
      await expect(state).toHaveText(original, { useInnerText: true });
      await button("Technical").press("Enter");
      await expect(practice).toContainText(key === "exchange" ? "Activity · 0" : "Refuse · residency_denied");
      expect(await storage()).toBe(before);
      expect(calls).toEqual([]);
    });
  }
}
