import { expect, test } from "@playwright/test";

test("interface style can switch between liquid, notion and brutalism", async ({
  page,
}) => {
  await page.goto("/data");

  const liquid = page.getByRole("button", { name: /Liquid Glass/ });
  const notion = page.getByRole("button", { name: /Notion 笔记/ });
  const brutalism = page.getByRole("button", { name: /Neo-Brutalism/ });
  await expect(liquid).toHaveAttribute("aria-pressed", "true");
  await expect(notion).toBeVisible();
  await expect(brutalism).toBeVisible();

  await notion.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-interface-style",
    "notion",
  );
  await expect(notion).toHaveAttribute("aria-pressed", "true");
  const notionRadius = await page.locator(".sidebar").evaluate(
    (element) => getComputedStyle(element).borderRadius,
  );
  expect(notionRadius).toBe("0px");
  const themeChoice = page
    .locator(".interface-settings-card")
    .getByRole("group", { name: "界面主题" });
  await themeChoice.getByRole("button", { name: "深色" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute(
    "data-interface-style",
    "notion",
  );

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-interface-style",
    "notion",
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(notion).toHaveAttribute("aria-pressed", "true");
  const overviewBackground = await page
    .locator(".count-grid")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(overviewBackground).toBe("rgba(0, 0, 0, 0)");

  await brutalism.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-interface-style",
    "brutalism",
  );
  const borderWidth = await page
    .locator(".section-card")
    .first()
    .evaluate((element) => getComputedStyle(element).borderTopWidth);
  expect(borderWidth).toBe("2px");

  await liquid.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-interface-style",
    "liquid",
  );
  const darkThemeButton = page
    .locator(".interface-settings-card")
    .getByRole("button", { name: "深色" });
  await expect(darkThemeButton).toHaveAttribute("aria-pressed", "true");
  const darkButtonColors = await darkThemeButton.evaluate((element) => {
    const style = getComputedStyle(element);
    return { color: style.color, background: style.backgroundColor };
  });
  expect(darkButtonColors.color).toBe("rgb(255, 255, 255)");
  expect(darkButtonColors.background).toBe("rgb(10, 132, 255)");
});
