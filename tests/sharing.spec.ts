import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { socialShareLinks } from "../lib/share";

test("share URLs preserve restaurant names and links without changing their query parameters", () => {
  const name = "Crumb & Butter / Mama T’s";
  const url =
    "https://openbuka.example/business/crumb?city=Lagos&ref=menu#food";
  for (const link of socialShareLinks(name, url)) {
    const target = new URL(link.href);
    if (link.id === "whatsapp") {
      expect(target.searchParams.get("text")).toBe(
        `Discover ${name} on OpenBuka\n${url}`,
      );
    } else {
      expect(
        target.searchParams.get(link.id === "facebook" ? "u" : "url"),
      ).toBe(url);
      if (link.id !== "facebook")
        expect(target.searchParams.get("text")).toBe(
          `Discover ${name} on OpenBuka`,
        );
    }
  }
});

test("restaurant cards open social destinations and copy their own link without native sharing", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: () => {
        throw new Error("Native sharing must not run");
      },
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/discover?city=Lagos&q=Ofada");
  const trigger = page.getByRole("button", { name: "Share Ofada & Co." });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Share this kitchen" });
  const url = await dialog.getByLabel("Or copy the link").inputValue();
  expect(new URL(url).pathname).toBe("/business/ofada-and-co");
  await expect(dialog).toContainText("Ofada & Co.");
  for (const link of socialShareLinks("Ofada & Co.", url)) {
    const destination = dialog.getByRole("link", {
      name: `Share on ${link.label} (opens in a new tab)`,
      exact: true,
    });
    await expect(destination).toHaveAttribute("href", link.href);
    // Capture the destination locally; never send a post or message during tests.
    await context.route(link.href, (route) =>
      route.fulfill({ contentType: "text/html", body: "Share destination" }),
    );
    const popupPromise = page.waitForEvent("popup");
    await destination.click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    expect(popup.url()).toBe(link.href);
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await popup.close();
  }
  await dialog.getByRole("button", { name: "Copy link" }).click();
  await expect(dialog.getByRole("status")).toHaveText(
    "Link copied. Ready to share.",
  );
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  expect(errors).toEqual([]);
});

test("profile sharing is accessible across screen sizes and handles clipboard denial", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: () => Promise.reject(new Error("Permission denied")),
      },
    });
  });
  await page.goto("/business/ravins-place");
  const trigger = page.getByRole("button", { name: "Share Ravins Place" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Share this kitchen" });
  for (const width of [320, 375, 390, 414, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(
      dialog.getByRole("button", { name: "Copy link" }),
    ).toBeInViewport();
    if ([320, 1440].includes(width)) {
      expect(
        (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze()
        ).violations,
      ).toEqual([]);
    }
  }
  await dialog.getByRole("button", { name: "Copy link" }).click();
  await expect(dialog.getByRole("status")).toHaveText(
    "Copy the selected link and paste it into your message.",
  );
  const input = dialog.getByLabel("Or copy the link");
  await expect(input).toBeFocused();
  expect(
    await input.evaluate(
      (el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!,
    ),
  ).toBe((await input.inputValue()).length);
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(dialog.getByRole("status")).toBeEmpty();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/images\/ravins-interior.jpg$/,
  );
});
