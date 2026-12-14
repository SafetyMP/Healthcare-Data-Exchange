import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function audit(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const report = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(report.violations).toEqual([]);
}

if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
  for (const suffix of ["", "/appendix"]) {
    test("staged fields never cross request boundaries in the same tab " + (suffix || "legacy"), async ({ page }) => {
      const stage = page.getByRole("button", { name: "Stage field preview" });
      const preview = page.getByLabel("Staged JSON");
      const research = "./#technical/research/granted/fields/selected/plan-requested" + suffix;
      for (const purpose of ["treatment", "derivative"]) {
        await page.goto(research);
        await expect(page.getByRole("heading", { name: "Trace the research request" })).toBeVisible();
        await expect(preview).toHaveCount(0);
        await stage.click();
        await expect(preview).toContainText("1985-03-12");
        await page.goto("./#technical/" + purpose + "/granted/fields/selected/plan-requested" + suffix);
        await expect(page.getByRole("heading", { name: "Trace the " + purpose + " request" })).toBeVisible();
        await expect(stage).toBeDisabled();
        await expect(preview).toHaveCount(0);
        await expect(page.getByRole("region", { name: "Field manifest" })).not.toContainText(/1985-03-12|patient-eu-001/);
        if (purpose === "derivative") {
          await page.getByRole("checkbox", { name: /name/i }).uncheck();
          await expect(stage).toBeEnabled();
          await stage.click();
          expect(Object.keys(JSON.parse(await preview.innerText())).sort()).toEqual(["id", "resourceType"]);
        }
      }
      // The effective grant remains true. Changing the selected trial still invalidates the preview.
      await page.goto(research);
      await stage.click();
      await expect(preview).toContainText("1985-03-12");
      await page.goto("./#technical/research/withheld/fields/opposite/plan-requested" + suffix);
      await expect(page.getByRole("link", { name: /Opposite consent/ })).toHaveAttribute("aria-current", "true");
      await expect(preview).toHaveCount(0);
      await expect(stage).toBeEnabled();
    });
  }
  for (const width of [360, 1280]) {
    test("bookmarked training cases have a direct return to the correct role at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      for (const [path, role, other] of [
        ["#recipient-followup", "disclosure", "First-disclosure case"],
        ["#technical/research/granted/fields/selected/plan-hold", "disclosure", "← Return to the selected privacy case"],
        ["#shift-handoff", "operator", "Operator file D"],
        ["#operator-guide/d/escalate/gateway", "operator", "Return to the operator case"],
      ]) {
        await page.goto("./" + path);
        const back = page.getByRole("link", { name: role === "operator" ? "Back to access review" : "Back to sharing requests", exact: true });
        await expect(page.getByRole("link", { name: other, exact: true })).toBeVisible();
        await expect(back).toHaveAttribute("href", "#" + role);
        await expect(back).toBeInViewport();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await back.click();
        await expect(page).toHaveURL(new RegExp("#" + role + "$"));
        const target = role === "operator" ? "policy" : "exchange";
        await expect(page.locator('[data-case-opening="' + target + '"] h1')).toBeFocused();
      }
    });
    test("profile evidence links return directly to the correct role at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      for (const [path, role, label] of [
        ["#technical/research/granted/fields/selected/plan-requested/appendix", "exchange", "sharing requests"],
        ["#operator-guide/d/open/gateway/appendix", "policy", "access review"],
      ]) {
        await page.goto("./" + path);
        await expect(page.getByRole("complementary", { name: "Developer trace" })).toBeVisible();
        const back = page.getByRole("link", { name: "← Back to " + label });
        await expect(back).toBeInViewport();
        await page.reload();
        await expect(back).toBeInViewport();
        await back.press("Enter");
        await expect(page.locator('[data-case-opening="' + role + '"] h1')).toBeFocused();
      }
    });
    test("business navigation stays within the two roles at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      for (const path of ["./", "./#operator"]) {
        await page.goto(path);
        await expect(page.locator('[data-case-opening="' + (path === "./" ? "exchange" : "policy") + '"]')).toBeVisible();
        const story = page.getByRole("link", { name: /SafetyMP/ });
        const key = path === "./" ? "exchange" : "policy";
        await expect(story).toHaveAttribute("href", "https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/" + key + ".md");
        await expect(story).toHaveAttribute("target", "_blank");
        await expect(story).toHaveAttribute("rel", "noopener noreferrer");
        const navigation = page.getByRole("main").getByRole("link").filter({ hasNotText: /SafetyMP/ });
        for (const link of await navigation.all()) {
          await expect(link).toHaveAttribute("href", /^#(operator|disclosure)$/);
        }
        const trace = page.getByRole("complementary", { name: "Developer trace" });
        await expect(trace).toBeHidden();
        await page.getByText("Technical evidence", { exact: true }).click();
        await expect(trace).toBeVisible();
        await expect(page.locator("[data-practice]")).toBeVisible();
        const sources = trace.getByRole("link");
        await expect(sources).toHaveCount(key === "exchange" ? 10 : 11);
        const repo = "https://github.com/SafetyMP/";
        const exchange = repo + "Healthcare-Data-Exchange";
        const mirror = repo + "healthcare-policy";
        const urls = [];
        for (const link of await sources.all()) {
          await expect(link).toHaveAttribute("target", "_blank");
          await expect(link).toHaveAttribute("rel", "noopener noreferrer");
          await expect(link).toHaveAttribute("href", /^https:\/\/github\.com\/SafetyMP\/(Healthcare-Data-Exchange|healthcare-policy)(?:\/blob\/main\/.+)?$/);
          urls.push(await link.getAttribute("href"));
        }
        expect(urls).toContain(exchange);
        expect(urls).toContain(exchange + "/blob/main/policy/authz.rego");
        if (key === "exchange") {
          expect(urls).toContain(exchange + "/blob/main/services/gateway/internal/handlers/disclosure_test.go");
        } else {
          expect(urls).toContain(exchange + "/blob/main/policy/authz_test.rego");
          expect(urls).toContain(mirror);
          expect(urls).toContain(mirror + "/blob/main/authz.rego");
          expect(urls).toContain(mirror + "/blob/main/scripts/test-canonical-publication.sh");
        }
        for (const link of await navigation.all()) {
          if (await link.evaluate(el => !!el.closest('aside[aria-label="Developer trace"], [data-explorer], [data-practice]'))) continue;
          await expect(link).toHaveAttribute("href", /^#(operator|disclosure|(technical|operator-guide)\/.+\/appendix)$/);
        }
      }
    });
    test("technical explorers preserve case state and expose source checks at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      for (const [url, name, count] of [["./", "Exchange explorer", 12], ["./#operator", "Policy mirror explorer", 7]] as const) {
        await page.goto(url);
        const panel = page.getByRole("region", { name });
        await expect(page.locator("[data-explorer]")).toBeHidden();
        const technical = page.getByRole("button", { name: "Technical", exact: true });
        await expect(technical).toBeVisible();
        const status = page.getByRole("status");
        const before = await status.innerText();
        await technical.click();
        await expect(panel).toBeVisible();
        await page.getByRole("button", { name: /Browse .* areas/ }).press("Enter");
        await expect(panel.getByLabel(/Explore .* areas/)).toBeFocused();
        if (url === "./") {
          await expect(panel).toContainText("200 · id, resourceType");
          await panel.getByLabel("Purpose for US clinician").selectOption("research");
          await expect(panel).toContainText("403 · The caller and patient");
          await panel.getByLabel("Synthetic patient").selectOption("patient-us-001");
          await expect(panel).toContainText("200 · id, resourceType, name, birthDate, gender");
          await panel.getByLabel("Grant this purpose").uncheck();
          await expect(panel).toContainText("403 · Consent for research");
        } else {
          const files = panel.getByLabel(/Compare against authz/);
          await expect(panel).toContainText("Byte stream matches · Named files differ");
          await files.selectOption("Original file");
          await expect(panel).toContainText("Byte stream matches · Named files match");
          await files.selectOption("Renamed file");
          await expect(panel).toContainText("Byte stream matches · Named files differ");
          await files.selectOption("Changed contents");
          await expect(panel).toContainText("Byte stream differs · Named files differ");
        }
        await audit(page);
        const areas = panel.getByLabel(/Explore .* areas/);
        await expect(areas.locator("option")).toHaveCount(count);
        for (let index = 0; index < count; index++) {
          await areas.selectOption({ index });
          const links = await panel.getByRole("link").evaluateAll(nodes => nodes.map(node => ({
            href: node.getAttribute("href"), target: node.getAttribute("target"), rel: node.getAttribute("rel"),
          })));
          expect(links.length).toBeGreaterThanOrEqual(3);
          expect(links.some(({ href }) => /test|spec/.test(href ?? ""))).toBe(true);
          for (const link of links) {
            expect(link.target).toBe("_blank");
            expect(link.rel).toBe("noopener noreferrer");
            expect(link.href).toMatch(/^https:\/\/github\.com\/SafetyMP\/(Healthcare-Data-Exchange|healthcare-policy)\/blob\/main\/[^#]+$/);
          }
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        }
        await page.getByRole("button", { name: "Back to my decision" }).click();
        await expect(panel).toBeHidden();
        expect(await status.innerText()).toEqual(before);
      }
    });
    test("disclosure queue narrows field release without inflating task completion at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 });
      const api: string[] = [];
      page.on("request", req => { if (/\/api\/|\/v1\//.test(req.url())) api.push(req.url()); });
      await page.goto("./");
      const result = page.getByRole("status");
      await expect(result).toContainText("0 details prepared · 3 requests waiting");
      await page.getByRole("button", { name: "Use the exchange" }).press("Enter");
      await expect(result).toContainText("3 details prepared · 2 US tasks restricted");
      await expect(page.getByText("Blocked by regional rules")).toBeVisible();
      await page.getByRole("button", { name: "Leave out Anna’s name" }).press("Enter");
      await expect(result).toContainText("Time to check age");
      await expect(result).toContainText("5 details prepared · 2 US tasks restricted");
      await expect(page.getByRole("main")).not.toContainText(/packet|extract|gateway|HTTP|JSON|patient-eu-001|Developer trace|resourceType|birthDate/i, { useInnerText: true });
      await expect(page.getByText("Number match only")).toBeVisible();
      await expect(page.getByText("Name withheld").last()).toBeVisible();
      await audit(page);
      await page.getByRole("button", { name: "Anna withdraws permission" }).press("Space");
      await expect(result).toContainText("Permission withdrawn");
      await expect(result).toContainText("2 details prepared · Research off");
      await page.getByText("Would a pilot pay for itself?").press("Enter");
      await expect(page.getByText(/120 hours a year/)).toBeVisible();
      await page.getByRole("button", { name: "4 minutes" }).click();
      await expect(page.getByText(/covers the pilot cost exactly/)).toBeVisible();
      await page.getByRole("button", { name: "6 minutes" }).click();
      await expect(page.getByText(/exceeds the cost by \$7,200/)).toBeVisible();
      await page.getByRole("link", { name: "Investigate a withdrawal" }).click();
      await expect(page.getByRole("heading", { name: "Did the change reach every team?" })).toBeVisible();
      await page.getByRole("link", { name: "Sharing requests" }).click();
      await expect(result).toContainText("2 details prepared · Research off");
      await page.getByText("Technical evidence", { exact: true }).press("Enter");
      await page.getByRole("link", { name: "Technical details for US clinician" }).click();
      await expect(page).toHaveURL(/#technical\/derivative\/granted\/fields\/selected\/plan-identifiers\/appendix$/);
      await page.getByRole("button", { name: "Stage field preview" }).click();
      expect(Object.keys(JSON.parse(await page.getByLabel("Staged JSON").innerText())).sort()).toEqual(["id", "resourceType"]);
      await page.getByRole("link", { name: /Opposite consent/ }).click();
      await expect(page.getByRole("button", { name: "Stage field preview" })).toBeDisabled();
      await expect(page.getByRole("link", { name: /selected privacy case/ })).toHaveCount(0);
      await audit(page);
      await page.getByRole("link", { name: /Back to sharing requests/ }).click();
      await expect(result).toContainText("2 details prepared · Research off");
      await page.getByText("Would a pilot pay for itself?").click();
      await expect(page.getByRole("button", { name: "6 minutes" })).toHaveAttribute("aria-pressed", "true");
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
      await expect(page.getByRole("list", { name: "Event timeline" })).toContainText("3 details released");
      await page.getByRole("button", { name: "Report the denial" }).click();
      await expect(status).toContainText("Report the earlier release");
      await page.getByRole("button", { name: "Report that access was allowed" }).click();
      await expect(status).toContainText("Open an investigation");
      await expect(page.getByRole("main")).not.toContainText(/packet|permitted read|gateway|HTTP|JSON|patient-eu-001|Developer trace|resourceType|birthDate/i, { useInnerText: true });
      await expect(status).toContainText("The refusal at 09:08 came too late");
      await audit(page);
      await page.getByText("What about copies already sent?").press("Enter");
      await expect(page.getByText(/office says it stopped/)).toBeVisible();
      await page.getByRole("button", { name: "By 09:10" }).click();
      await expect(page.getByText(/office now gives conflicting answers/)).toBeVisible();
      await expect(page.getByText(/office received the notice/)).toBeVisible();
      await page.getByText("Technical evidence", { exact: true }).press("Enter");
      await page.getByRole("link", { name: "See technical evidence" }).click();
      await expect(page).toHaveURL(/#operator-guide\/d\/escalate\/gateway\/appendix$/);
      await expect(page.getByText(/HTTP 200 · allowed/)).toBeVisible();
      await page.getByRole("link", { name: "Published mirror" }).click();
      await expect(page).toHaveURL(/mirror\/appendix$/);
      await expect(page.getByRole("link", { name: "Return to the operator case" })).toHaveCount(0);
      await audit(page);
      await page.getByRole("link", { name: /Back to access review/ }).click();
      await expect(status).toContainText("Open an investigation");
      await page.getByText("What about copies already sent?").click();
      await expect(page.getByText(/office now gives conflicting answers/)).toBeVisible();
    });
  }
} else {
  test("gateway mode ignores the operator exercise @smoke", async ({ page }) => {
    await page.goto("./#operator");
    await expect(page.getByRole("heading", { name: "Gateway reference" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Show full shift" })).toHaveCount(0);
  });
}
