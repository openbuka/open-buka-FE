import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

test("application rejects malformed values, focuses errors and keeps step data", async ({
  page,
}) => {
  await page.goto("/business/join?type=home-kitchen");
  await page
    .getByRole("textbox", { name: "Business name", exact: true })
    .fill("   ");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Business name", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("textbox", { name: "Business name", exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await page
    .getByRole("textbox", { name: "Business name", exact: true })
    .fill("  Nneka’s Kitchen  ");
  await page
    .getByRole("combobox", { name: "State", exact: true })
    .selectOption("Enugu");
  await page
    .getByRole("textbox", { name: "Neighbourhood", exact: true })
    .fill("Independence Layout");
  await page
    .getByRole("textbox", {
      name: "What makes your food special?",
      exact: true,
    })
    .fill("Family meals cooked fresh every morning.");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Your name", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill("Nneka Obi");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("not-an-email");
  await page
    .getByRole("textbox", { name: "Phone number", exact: true })
    .fill("+++++++");
  await page
    .getByRole("button", { name: "Create my application preview" })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Email address", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByText("Enter a valid email address.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Enter a valid phone number.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 320, height: 800 });
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("nneka@example.com");
  const country = page.getByRole("combobox", { name: "Country calling code" });
  const phone = page.getByRole("textbox", {
    name: "Phone number",
    exact: true,
  });
  const phoneBox = await phone.boundingBox();
  expect(phoneBox!.x + phoneBox!.width).toBeLessThanOrEqual(320);
  await country.selectOption("GH");
  await phone.fill("0244 123 456");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Back to your kitchen" }).click();
  await expect(
    page.getByRole("textbox", { name: "Business name", exact: true }),
  ).toHaveValue("  Nneka’s Kitchen  ");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Email address", exact: true }),
  ).toHaveValue("nneka@example.com");
  await expect(country).toHaveValue("GH");
  await expect(phone).toHaveValue("0244 123 456");
  await page
    .getByRole("button", { name: "Create my application preview" })
    .click();
  await expect(
    page.getByRole("heading", { name: "A good start for Nneka’s Kitchen." }),
  ).toBeVisible();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download application" }).click();
  const path = await (await downloaded).path();
  if (!path)
    throw new Error("The business application download has no local file");
  expect(JSON.parse(await readFile(path, "utf8"))).toMatchObject({
    city: "Enugu",
    phone: "+233244123456",
  });
});

test("contact and foodie sign-in forms validate before accepting values", async ({
  page,
}) => {
  await page.goto("/contact");
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill("  ");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("bad@");
  await page
    .getByRole("textbox", { name: "Your message", exact: true })
    .fill("   ");
  await page.getByRole("button", { name: "Prepare my message" }).click();
  await expect(
    page.getByRole("textbox", { name: "Your name", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("textbox", { name: "Your message", exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill("Nneka Obi");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("nneka@example.com");
  await page
    .getByRole("textbox", { name: "Your message", exact: true })
    .fill("I would like to suggest a local kitchen.");
  await page.getByRole("button", { name: "Prepare my message" }).click();
  await expect(
    page.getByRole("heading", { name: "Your message is ready." }),
  ).toBeVisible();
  await page.goto("/sign-in");
  const email = page.getByRole("textbox", {
    name: "Email address",
    exact: true,
  });
  await email.fill("not-an-email");
  await page.getByRole("button", { name: "Send sign-in code" }).click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription(
    "Enter a valid email address.",
  );
  await expect(page.getByRole("textbox", { name: "Sign-in code" })).toHaveCount(
    0,
  );
});

test("checkout requires a delivery address and allows switching back to pickup", async ({
  page,
}) => {
  await page.goto("/business/mama-ts-kitchen");
  await page
    .getByRole("button", { name: "Add Smoky party jollof to bag", exact: true })
    .click();
  await page.getByRole("button", { name: "Open bag, 1 items" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "Delivery · ₦1,000" }).check();
  await dialog.getByRole("button", { name: "Review demo order" }).click();
  await dialog
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill("Nneka");
  await dialog
    .getByRole("textbox", { name: "Delivery address", exact: true })
    .fill("short");
  await dialog.getByRole("button", { name: "Complete demo checkout" }).click();
  await expect(
    dialog.getByRole("textbox", { name: "Delivery address", exact: true }),
  ).toBeFocused();
  await expect(
    dialog.getByText(
      "Enter a delivery address with street, neighbourhood and city.",
      { exact: true },
    ),
  ).toBeVisible();
  await dialog.getByRole("radio", { name: "Pickup · free" }).check();
  await expect(
    dialog.getByRole("textbox", { name: "Delivery address", exact: true }),
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: "Complete demo checkout" }).click();
  await expect(
    dialog.getByRole("heading", { name: "You’re all set for the demo." }),
  ).toBeVisible();
});

test("input focus has no rings and select chevrons remain centred and inset at all nine widths", async ({
  page,
}) => {
  for (const width of [320, 375, 390, 414, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/surprise-me", "/business/join", "/discover"]) {
      await page.goto(route);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const select of await page
        .locator('select[data-slot="native-select"]:visible')
        .all()) {
        await select.focus();
        const box = await select.evaluate((element) => {
          const icon = element.parentElement!.querySelector(
            '[data-slot="native-select-icon"]',
          )!;
          const a = element.getBoundingClientRect(),
            b = icon.getBoundingClientRect(),
            style = getComputedStyle(element);
          return {
            rightGap: a.right - b.right,
            centreOffset: Math.abs(
              (a.top + a.bottom) / 2 - (b.top + b.bottom) / 2,
            ),
            outline: style.outlineStyle,
            shadow: style.boxShadow,
          };
        });
        expect(box.rightGap, width + "px " + route).toBeGreaterThanOrEqual(9);
        expect(box.centreOffset, width + "px " + route).toBeLessThan(1);
        expect(box.outline, width + "px " + route).toBe("none");
        expect(box.shadow, width + "px " + route).toBe("none");
      }
      for (const field of await page
        .locator('[data-slot="input"]:visible,[data-slot="textarea"]:visible')
        .all()) {
        await field.focus();
        expect(
          await field.evaluate((e) => ({
            outline: getComputedStyle(e).outlineStyle,
            shadow: getComputedStyle(e).boxShadow,
          })),
        ).toEqual({ outline: "none", shadow: "none" });
      }
    }
  }
});
