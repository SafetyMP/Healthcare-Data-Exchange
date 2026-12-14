import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
  test("gateway mode ignores the synthetic briefing route @smoke", async ({ page }) => {
    await page.goto("./#shift-handoff");
    await expect(page.getByRole("heading", { name: "Gateway reference" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Shift review" })).toHaveCount(0);
  });
} else for (const width of [390, 1280]) {
  test("a withdrawal briefing distinguishes earlier copies and gateway reads at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const api: string[] = [];
    page.on("request", request => {
      if (/\/api\/|\/v1\/|\/policy-data|\/data\/config/.test(request.url())) api.push(request.url());
    });
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const radio = (name: string) => page.getByRole("radio", { name });
    const audit = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations).toEqual([]);
    };
    await page.goto("./#research-request/research");
    await page.getByRole("link", { name: "Brief the next shift after withdrawal" }).click();
    await expect(page.getByRole("heading", { name: "Did access stop at 09:00?" })).toBeFocused();
    await expect(button("Next record")).toBeDisabled();
    await audit();
    await radio("Report only the denial").press("Space");
    await button("Next record").press("Enter");
    await expect(page.getByRole("heading", { name: /N-24/ })).toBeFocused();
    await button("Back").click();
    await expect(radio("Report only the denial")).toBeChecked();
    await button("Next record").click();
    await radio("Ask how").check();
    await button("Next record").click();
    await radio("Resolve conflicting").check();
    await button("Check my briefing").click();
    await expect(page.getByText(/Revise your choice/)).toHaveCount(1);
    await expect(page.getByText("Flag a permitted read", { exact: true })).toBeVisible();
    await audit();
    await expect(page.locator("a[download]")).toHaveCount(0);
    await expect(page.getByText(/Print briefing|Download briefing/)).toHaveCount(0);
    await button("Service owner").press("Enter");
    const handoff = page.getByRole("region", { name: "Next shift briefing" });
    await expect(handoff).toContainText("Flag a permitted read");
    await expect(handoff).not.toContainText("Report only the denial");
    await button("South privacy lead").click();
    await expect(handoff).toContainText("Which work continued on S-31");
    await button("09:03").click();
    await expect(button("Next record")).toBeDisabled();
    await expect(handoff).toHaveCount(0);
    await expect(page.getByText(/No matching gateway response/)).toBeVisible();
    await radio("Request a gateway check").check();
    await button("Next record").click();
    await radio("Ask how").check();
    await button("Next record").click();
    await expect(page.getByText(/still in use/)).toHaveCount(0);
    await radio("Review retention").check();
    await button("Check my briefing").click();
    await expect(page.getByText(/Revise your choice/)).toHaveCount(0);
    await expect(page.getByText(/Deletion remains unverified/)).toBeVisible();
    await button("South privacy lead").click();
    await expect(handoff).toContainText("Where does South still keep S-31");
    await expect(handoff).not.toContainText("Which work continued on S-31");
    await button("Start over").click();
    await expect(button("Next record")).toBeDisabled();
    await page.reload();
    await expect(button("09:10")).toHaveAttribute("aria-pressed", "true");
    expect(api).toEqual([]);
  });
}
