import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function audit(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator("a[download]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /download|print|export|clipboard/i })).toHaveCount(0);
  const report = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(report.violations).toEqual([]);
}

if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") for (const width of [320, 390, 1280]) {
  test("the coordinator can finish the task only with consent and the necessary details at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("./");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const preview = page.getByRole("region", { name: "Study preview" });
    const result = page.getByRole("status");
    await button("Number and type").press("Enter");
    await expect(preview).toContainText("patient-eu-001");
    await expect(preview).not.toContainText("1985-03-12");
    await button("Confirm age").press("Enter");
    await expect(preview).toContainText("Row still open");
    await button("Return to steward").press("Enter");
    await expect(preview).toContainText("miss today’s review");
    await button("Leave out Anna’s name").click();
    await expect(preview).toContainText("miss today’s review");
    await expect(result).toContainText("0 of 3 tasks");
    await expect(result).toContainText("4 details prepared");
    await expect(result).toContainText("Two extra details support no extra task");
    await button("Include birth date").click();
    await expect(preview).toContainText("1985-03-12");
    await expect(preview).not.toContainText("miss today’s review");
    await button("Return to steward").click();
    await expect(preview).toContainText("second review");
    await button("Confirm age").click();
    await expect(preview).toContainText("Age confirmed");
    await expect(result).toContainText("1 of 3 tasks");
    await button("Technical").press("Enter");
    await expect(page.getByText("Technical evidence", { exact: true })).toBeFocused();
    const trial = page.getByLabel("Trial input");
    const trace = page.getByRole("region", { name: "Field comparison" });
    await trial.selectOption("consent");
    await expect(trace).toContainText("Your decision · 3 prepared");
    await expect(trace).toContainText("Trial · 0 prepared");
    await expect(trace).toContainText("403 · Consent for research is not granted");
    await trial.selectOption("region");
    await expect(trace).toContainText("403 · The caller and patient are in different regions");
    await button("Reset trial").click();
    await expect(trace).toContainText("Trial · 3 prepared");
    await page.getByLabel("Request to trace").selectOption("1");
    await trial.selectOption("region");
    await expect(trace).toContainText("Your decision · 0 prepared");
    await expect(trace).toContainText("Trial · 5 prepared");
    await page.getByLabel("Request to trace").selectOption("2");
    await trial.selectOption("request");
    await expect(trace).toContainText("Your decision · 2 prepared");
    await expect(trace).toContainText("Trial · 0 prepared");
    await button("Back to my decision").press("Enter");
    await expect(page.getByRole("heading", { name: "How should you respond?" })).toBeFocused();
    await expect(preview).toContainText("Age confirmed");
    await button("Anna withdraws permission").press("Space");
    await expect(preview).not.toContainText("Age confirmed");
    await expect(button("Confirm age")).toBeDisabled();
    await expect(page.getByRole("main")).not.toContainText(/patient-eu-001|1985-03-12/);
    await expect(result).toContainText("2 details prepared");
    await expect(trial).toHaveValue("same");
    await button("Anna gives permission again").click();
    await expect(preview).not.toContainText("Age confirmed");
    await button("Hold for review").click();
    await expect(preview).not.toContainText(/patient-eu-001|1985-03-12/);
    await page.getByText("What if another team already had a copy?").click();
    await button("Different copy").click();
    await button("Privacy lead").click();
    await expect(page.getByText(/Redirect the follow-up/)).toBeVisible();
    await button("Study coordinator").click();
    await expect(page.getByText(/R3 tells you nothing/)).toBeVisible();
    await button("Two accounts").click();
    await expect(page.getByText(/R3 tells you nothing/)).toHaveCount(0);
    await button("Privacy lead").click();
    await expect(page.getByText(/Both accounts need review/)).toBeVisible();
    await page.getByText("Would a pilot pay for itself?").click();
    await page.getByLabel("Minutes freed per request").fill("5");
    await expect(page.getByText(/exceeds the cost by \$3,600/)).toBeVisible();
    await button("Run a shadow pilot").click();
    await page.getByLabel(/Simulate a test/).check();
    await expect(page.getByText(/Stop the pilot/)).toBeVisible();
    await page.getByLabel("Monthly requests").fill("");
    await expect(page.getByText(/exceeds the cost/)).toHaveCount(0);
    await expect(page.getByText(/Stop the pilot/)).toBeVisible();
    await page.getByLabel("Monthly requests").fill("300");
    await audit(page);
  });

  test("response scope, recipient assignments and release effort at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("./#operator");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const report = page.getByRole("status");
    await button("Make a report ↓").press("Enter");
    await expect(page.getByRole("heading", { name: "What would you report?" })).toBeFocused();
    for (const [label, expected] of [
      ["File A · Silence", "We cannot say"],
      ["File B · One reply", "Confirm one refusal"],
      ["File C · Three refusals", "We cannot say"],
    ]) {
      await button(label).press("Enter");
      await button("Report the denial").click();
      await expect(report).toContainText(expected);
    }
    await button("Technical").press("Enter");
    await expect(page.getByText("Technical evidence", { exact: true })).toBeFocused();
    const trace = page.getByRole("region", { name: "Observation comparison" });
    await page.getByRole("combobox", { name: "Extra response", exact: true }).selectOption("deny");
    await expect(trace).toContainText("Original · Obtain evidence");
    await expect(trace).toContainText("Trial · Confirm one denial");
    await page.getByLabel("Team on extra response").selectOption("Registry team");
    await expect(trace).toContainText("Trial · Obtain evidence");
    await page.getByLabel("Team on extra response").selectOption("EU visiting research team");
    await page.getByRole("combobox", { name: "Extra response", exact: true }).selectOption("leak");
    await expect(trace).toContainText("Trial · Investigate access");
    await button("Reset response").click();
    await expect(trace).toContainText("Trial · Obtain evidence");
    await expect(report).toContainText("We cannot say");
    await button("Back to my decision").click();
    await expect(page.getByRole("heading", { name: "What would you report?" })).toBeFocused();
    await expect(report).toContainText("We cannot say");
    await button("File D · Original shift").click();
    await page.getByText("What about copies already sent?").click();
    await button("By 09:10").click();
    await page.getByLabel("Next step for Records service").selectOption("confirm");
    await page.getByLabel("Next step for North study office").selectOption("request-disposition");
    await page.getByLabel("Next step for South study office").selectOption("reconcile-use");
    const brief = page.getByRole("region", { name: "Corrected briefing" });
    await button("Build my briefing").click();
    await expect(brief).toContainText("2 of 3 assignments");
    await expect(brief).toContainText("Revise · Records service");
    await page.getByLabel("Next step for Records service").selectOption("escalate");
    await expect(brief).toHaveCount(0);
    await button("Build my briefing").click();
    await expect(brief).toContainText("3 of 3 assignments");
    await page.getByText("Would one shared rule update justify the work?").click();
    await expect(page.getByText(/Separate · 320/)).toBeVisible();
    await expect(page.getByText(/Shared · 340/)).toBeVisible();
    await button("Test shared updates").click();
    await expect(page.getByText(/20 more minutes/)).toBeVisible();
    await expect(page.getByText(/takes more time to run than it saves/)).toBeVisible();
    await button("6 systems").click();
    await expect(page.getByText(/Separate · 960/)).toBeVisible();
    await expect(page.getByText(/Shared · 500/)).toBeVisible();
    await expect(page.getByText(/460 fewer minutes/)).toBeVisible();
    await audit(page);
    await button("By 09:03").click();
    await expect(brief).toHaveCount(0);
    await expect(button("Build my briefing")).toBeDisabled();
    await expect(page.getByRole("region", { name: "Assign next steps" })).not.toContainText(/09:04|09:08|conflicting answers/);
  });
}
