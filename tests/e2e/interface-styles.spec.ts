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
  await page.getByLabel("主题").selectOption("dark");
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
});
