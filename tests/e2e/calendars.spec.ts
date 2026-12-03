import { expect, test } from "@playwright/test";

test("fitness calendar shows body part, exercise, reps and sets", async ({
  page,
}) => {
  await page.goto("/fitness");
  await page.getByRole("button", { name: "动作库" }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "新增动作" })
    .first()
    .click();
  let dialog = page.getByRole("dialog", { name: "新增动作" });
  await dialog.getByLabel("动作名称").fill("E2E 卧推");
  await dialog.getByLabel("训练部位").fill("胸");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("button", { name: "本周训练" }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "开始训练" })
    .first()
    .click();
  dialog = page.getByRole("dialog", { name: "开始训练" });
  await dialog.getByLabel("训练名称").fill("E2E 胸部训练");
  await dialog.getByRole("button", { name: "开始" }).click();
  const drawer = page.getByRole("complementary", { name: "E2E 胸部训练" });
  await drawer.getByLabel("次数").fill("8");
  await drawer.getByRole("button", { name: "添加一组" }).click();
  await drawer.getByRole("button", { name: "添加一组" }).click();
  await drawer.getByRole("button", { name: "关闭详情" }).click();

  await page.getByRole("button", { name: "训练日历" }).click();
  await expect(page.getByText("E2E 胸部训练")).toBeVisible();
  await expect(page.getByText(/胸 · E2E 卧推 8 次 × 2 组/)).toBeVisible();
});

test("diet calendar shows daily meals", async ({ page }) => {
  await page.goto("/diet");
  await page.getByRole("button", { name: "本周餐单" }).click();
  const today = await page.evaluate(() => {
    const date = new Date();
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  });
  await page
    .getByRole("button", { name: `${today} 午餐 添加餐食` })
    .click();
  const dialog = page.getByRole("dialog", { name: "添加餐食" });
  await dialog.getByLabel("餐食内容").fill("E2E 日历午餐");
  await dialog.getByRole("button", { name: "保存" }).click();

  await page.getByRole("button", { name: "饮食日历" }).click();
  await expect(page.getByText("E2E 日历午餐")).toBeVisible();
  const todayCell = page.locator(".calendar-cell.today");
  const mealRows = todayCell.locator(".calendar-meal");
  await expect(mealRows).toHaveCount(3);
  await expect(mealRows.nth(0)).toContainText("早");
  await expect(mealRows.nth(0)).not.toContainText("E2E 日历午餐");
  await expect(mealRows.nth(1)).toContainText("午");
  await expect(mealRows.nth(1)).toContainText("E2E 日历午餐");
  await expect(mealRows.nth(2)).toContainText("晚");
  await expect(mealRows.nth(2)).not.toContainText("E2E 日历午餐");
  const emptyDayCell = page
    .locator(".calendar-cell:not(.today):not(.empty)")
    .filter({ hasNot: page.locator(".calendar-meal") })
    .first();
  await expect(emptyDayCell).toBeVisible();
  await expect(emptyDayCell).not.toContainText("早");
  await expect(emptyDayCell).not.toContainText("午");
  await expect(emptyDayCell).not.toContainText("晚");
});
