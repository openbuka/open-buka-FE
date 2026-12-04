import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

async function openNotificationSettings(page: Page) {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: /Wuse 2/ }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  const bell = page.getByRole("button", { name: "Order notifications" });
  await bell.click();
  await page.getByRole("link", { name: "Notification preferences" }).click();
}

test("saved notification preferences control the order bell and follow settings navigation", async ({
  page,
}) => {
  await openNotificationSettings(page);
  const bell = page.getByRole("button", { name: "Order notifications" });
  const tabs = page.getByRole("tablist", { name: "Account settings" });
  const tab = tabs.getByRole("tab", { name: "Notifications" });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL("/vendor/settings/notifications");
  const arriving = page.getByRole("checkbox", {
    name: "New orders",
    exact: true,
  });
  const preparing = page.getByRole("checkbox", {
    name: "In preparation",
    exact: true,
  });
  const handoff = page.getByRole("checkbox", {
    name: "Ready for handoff",
    exact: true,
  });
  const save = page.getByRole("button", { name: "Save preferences" });
  await arriving.uncheck();
  await preparing.uncheck();
  await save.click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await page.reload();
  await expect(arriving).not.toBeChecked();
  await expect(preparing).not.toBeChecked();
  await expect(handoff).toBeChecked();
  await bell.click();
  const popover = page.getByRole("dialog", { name: "Order notifications" });
  await expect(
    popover.getByRole("button", { name: /Open ready order/ }),
  ).toHaveCount(1);
  await expect(
    popover.getByRole("button", { name: /Open (new|preparing) order/ }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await handoff.uncheck();
  await save.click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await bell.click();
  await expect(
    popover.getByText("Your order notifications are paused."),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bell).toBeFocused();
  await tab.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Verification" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tabs.getByRole("tab", { name: "Verification" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.goBack();
  await expect(tab).toHaveAttribute("aria-selected", "true");
});

test("order sounds are opt-in and only announce matching changes in the current outlet", async ({
  page,
}) => {
  const counter = "test-notification-sound-starts";
  await page.addInitScript((key) => {
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      start.call(this, when);
      sessionStorage.setItem(
        key,
        String(Number(sessionStorage.getItem(key)) + 1),
      );
    };
  }, counter);
  const soundStarts = () =>
    page.evaluate((key) => Number(sessionStorage.getItem(key)), counter);

  await openNotificationSettings(page);
  const sound = page.getByRole("checkbox", {
    name: "Notification sound",
    exact: true,
  });
  const save = page.getByRole("button", { name: "Save preferences" });
  await expect(sound).not.toBeChecked();
  await expect.poll(soundStarts).toBe(0);
  await page
    .getByRole("button", { name: "Preview sound", exact: true })
    .click();
  await expect.poll(soundStarts).toBeGreaterThan(0);
  const startsPerChime = await soundStarts();
  await expect(sound).not.toBeChecked();

  await sound.check();
  await page
    .getByRole("checkbox", { name: "Ready for handoff", exact: true })
    .uncheck();
  await save.click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await page.reload();
  await expect(sound).toBeChecked();
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Open ticket #1084" }),
  ).toBeVisible();
  expect(await soundStarts()).toBe(startsPerChime);

  await page.getByRole("button", { name: "Open ticket #1084" }).click();
  await page.getByRole("button", { name: "Accept order #1084" }).click();
  const confirmation = page.getByRole("alertdialog", { name: /#1084/ });
  await confirmation
    .getByRole("button", { name: "Accept order", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  await expect.poll(soundStarts).toBe(2 * startsPerChime);

  await page.getByRole("button", { name: "Mark ready #1084" }).click();
  await confirmation
    .getByRole("button", { name: "Mark ready", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  const bell = page.getByRole("button", { name: "Order notifications" });
  await bell.click();
  await expect(
    page.getByRole("button", { name: "Open ready order #1084" }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");

  const switcher = page.getByRole("button", { name: /^Switch workspace,/ });
  await switcher.click();
  await page
    .getByRole("dialog", { name: "Switch workspace" })
    .getByRole("button", { name: /Gwarinpa/ })
    .click();
  await expect(switcher).toHaveAccessibleName(/Gwarinpa/);
  await expect(
    page.getByRole("button", { name: "Open ticket #2041" }),
  ).toBeVisible();
  expect(await soundStarts()).toBe(2 * startsPerChime);

  await bell.click();
  await page.getByRole("link", { name: "Notification preferences" }).click();
  await sound.uncheck();
  await save.click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  await page.getByRole("button", { name: "Open ticket #2041" }).click();
  await page.getByRole("button", { name: "Accept order #2041" }).click();
  await page
    .getByRole("alertdialog", { name: /#2041/ })
    .getByRole("button", { name: "Accept order", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Mark ready #2041" }),
  ).toBeVisible();
  expect(await soundStarts()).toBe(2 * startsPerChime);
});
