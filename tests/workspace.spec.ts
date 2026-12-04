import { expect, test, type Locator } from "@playwright/test";

test("workspace fields and vendor sign-in show a single border on focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  async function checkField(field: Locator) {
    const restingColor = await field.evaluate(
      (el) => getComputedStyle(el).borderTopColor,
    );
    const restingSize = await field.boundingBox();
    await field.focus();
    await expect(field).toHaveCSS("border-width", "1px");
    await expect(field).toHaveCSS("border-style", "solid");
    await expect(field).toHaveCSS("outline-style", "none");
    await expect(field).toHaveCSS("box-shadow", "none");
    await expect(field).not.toHaveCSS("border-top-color", restingColor);
    const focusedSize = await field.boundingBox();
    expect(focusedSize?.width).toBe(restingSize?.width);
    expect(focusedSize?.height).toBe(restingSize?.height);
  }

  await page.goto("/workspace/fields");
  const form = page.getByRole("form", { name: "Team member access" });
  for (const field of [
    form.getByLabel(/Display name/),
    form.getByLabel(/Example password/),
    form.getByRole("combobox", { name: "Workspace role" }),
    form.getByLabel("Access notes"),
    form.getByRole("button", { name: /Access start date/ }),
  ]) {
    await checkField(field);
  }

  await page.goto("/vendor/sign-in");
  await checkField(page.getByRole("textbox", { name: "Work email address" }));
});

test("role previews use separate records and restore the storefront when leaving", async ({
  page,
}) => {
  await page.goto("/workspace");
  const roles = page.getByRole("navigation", { name: "Role previews" });
  await expect(page.getByRole("table", { name: "Order queue" })).toBeVisible();
  await page.getByRole("searchbox").fill("OB-1046");
  await page.getByRole("button", { name: "Show details for OB-1046" }).click();
  await expect(
    page
      .getByRole("table", { name: "Order queue" })
      .getByText(/Confirm the order reference at handover/),
  ).toBeVisible();

  for (const [role, table] of [
    ["Admin", "Vendor applications"],
    ["Foodie", "My orders"],
    ["Supplier", "Supply orders"],
  ]) {
    await roles.getByRole("link", { name: role, exact: true }).click();
    await expect(page.getByRole("table", { name: table })).toBeVisible();
    await expect(page.getByRole("searchbox")).toHaveValue("");
  }
  await page.getByRole("link", { name: "OpenBuka website" }).click();
  await expect(page.getByRole("search")).toBeVisible();
  await expect(page.getByRole("button", { name: /Open bag/ })).toBeVisible();
});

test("sample fulfilment actions keep lifecycle, feedback and button states consistent", async ({
  page,
}) => {
  await page.goto("/workspace/components");
  const feedback = page.getByRole("main").getByRole("status");
  await page.getByRole("button", { name: "Cancel order" }).click();
  await expect(feedback).toContainText("cancelled");
  await expect(
    page.getByRole("button", { name: "Confirm stock" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Reset example" }).click();
  for (const action of [
    "Confirm stock",
    "Mark dispatched",
    "Confirm receipt",
  ]) {
    await page.getByRole("button", { name: action }).click();
  }
  await expect(feedback).toContainText("confirmed receipt");
  await expect(
    page.getByRole("button", { name: "Cancel order" }),
  ).toBeDisabled();
  await expect(page.getByRole("button", { name: "Received" })).toBeDisabled();
});

function dayInMonth(picker: Locator, month: string, day: number) {
  return picker
    .getByRole("button", { name: new RegExp(month) })
    .filter({ hasText: new RegExp(`^${day}$`) });
}

test.describe("workspace calendars", () => {
  test.use({ timezoneId: "Africa/Lagos" });

  test("the sales report hydrates and navigates between workspace views without rendering errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (
        /hydrat|instant-shell-url-data|URL data during prerendering|accessed outside of.*Suspense/i.test(
          message.text(),
        )
      ) {
        errors.push(message.text());
      }
    });
    // Recreate the range punctuation used by the browser in the reported mismatch.
    await page.addInitScript(() => {
      const formatRange = Intl.DateTimeFormat.prototype.formatRange;
      Intl.DateTimeFormat.prototype.formatRange = function (start, end) {
        return formatRange.call(this, start, end).replace(/\s*–\s*/g, " – ");
      };
    });

    await page.goto("/workspace/tables");
    const reportRange = page
      .getByRole("main")
      .getByText("1–3 Dec 2026", { exact: true });
    await expect(reportRange).toBeVisible();
    const library = page.getByRole("navigation", { name: "Component library" });
    await library.getByRole("link", { name: "Form fields" }).click();
    await expect(
      page.getByRole("form", { name: "Team member access" }),
    ).toBeVisible();
    await library.getByRole("link", { name: "Tables & cards" }).click();
    await expect(reportRange).toBeVisible();
    await page.reload();
    await expect(reportRange).toBeVisible();
    await page.getByRole("button", { name: "Today", exact: true }).click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "2 transactions · 3 Dec 2026",
    );
    expect(errors).toEqual([]);
  });

  test("a keyboard-selected date passes form validation and clears on reset", async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date("2026-12-10T12:00:00Z"));
    await page.goto("/workspace/fields");
    const form = page.getByRole("form", { name: "Team member access" });
    const trigger = form.getByRole("button", { name: /Access start date/ });
    const check = form.getByRole("button", { name: "Check details" });
    const submittedDate = () =>
      form.evaluate((element) =>
        new FormData(element as HTMLFormElement).get("startsOn"),
      );

    await form.getByLabel(/Display name/).fill("Amaka Obi");
    await form.getByLabel(/Email address/).fill("amaka@example.com");
    await form.getByLabel(/Example password/).fill("LunchMenu12");
    await check.click();
    await expect(trigger).toHaveAttribute("aria-invalid", "true");
    await expect(trigger).toHaveAccessibleDescription(/Choose a start date/);
    await expect(trigger).toBeFocused();

    await trigger.press("Enter");
    const picker = page.getByRole("dialog", { name: "Access start date" });
    await expect(dayInMonth(picker, "December", 10)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(dayInMonth(picker, "December", 11)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(picker).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(await submittedDate()).toBe("2026-12-11");
    await check.click();
    await expect(form.getByRole("status")).toHaveText(
      "Example details checked.",
    );

    await form.getByRole("button", { name: "Reset" }).click();
    expect(await submittedDate()).toBe("");
    await expect(form.getByRole("status")).toBeEmpty();
    await trigger.press("Enter");
    await expect(picker.getByRole("grid")).toBeVisible();
    await expect(picker.getByRole("gridcell", { selected: true })).toHaveCount(
      0,
    );
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("the sales calendar applies inclusive ranges and discards cancelled changes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/workspace/tables");
    const payments = page.getByRole("table", { name: "Customer payments" });
    const orders = payments.getByRole("rowheader");
    const custom = page.getByRole("button", { name: "Custom", exact: true });
    const picker = page.getByRole("dialog", {
      name: "Custom reporting period",
    });
    const apply = picker.getByRole("button", { name: "Apply range" });
    const dec2 = dayInMonth(picker, "December", 2);

    await expect(orders).toHaveCount(4);
    await custom.click();
    await expect(dayInMonth(picker, "December", 4)).toBeDisabled();
    await dec2.click();
    await expect(apply).toBeDisabled();
    await picker.getByRole("button", { name: "Cancel" }).click();
    await expect(orders).toHaveCount(4);
    await expect(custom).toBeFocused();

    await custom.click();
    await dec2.click();
    await dec2.click();
    await apply.click();
    await expect(orders).toHaveCount(1);
    await expect(orders).toContainText("OB-1049");
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "1 transaction · 2 Dec 2026",
    );

    await custom.click();
    await picker.getByRole("button", { name: /previous month/i }).click();
    await dayInMonth(picker, "November", 30).click();
    await picker.getByRole("button", { name: /next month/i }).click();
    await dayInMonth(picker, "December", 1).click();
    await apply.click();
    await expect(orders).toHaveCount(2);
    await expect(orders).toHaveText([/OB-1046/, /OB-1041/]);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "2 transactions · 30 Nov – 1 Dec 2026",
    );
  });
});
