import { expect, test } from "@playwright/test";

test("reading module tracks book progress and notes", async ({ page }) => {
  await page.goto("/reading");
  await page.getByRole("button", { name: "添加书籍" }).first().click();
  const dialog = page.getByRole("dialog", { name: "添加书籍" });
  await dialog.getByLabel("书名").fill("E2E 阅读书");
  await dialog.getByLabel("作者").fill("测试作者");
  await dialog.getByLabel("总页数").fill("200");
  await dialog.getByRole("button", { name: "添加" }).click();

  const drawer = page.getByRole("complementary", { name: "E2E 阅读书" });
  await expect(drawer).toBeVisible();
  await drawer.getByLabel("读到第几页").fill("80");
  await drawer.getByLabel("阅读分钟").fill("45");
  await drawer.getByRole("button", { name: "记录本次进度" }).click();
  await expect(drawer.getByText("0 → 80 页")).toBeVisible();

  await drawer.getByLabel("笔记页码").fill("50");
  await drawer.getByLabel("读书笔记内容").fill("E2E 阅读笔记");
  await drawer.getByRole("button", { name: "添加笔记" }).click();
  await expect(drawer.getByText("E2E 阅读笔记")).toBeVisible();
  await drawer.getByRole("button", { name: "关闭详情" }).click();

  await expect(page.locator(".reading-book")).toContainText("40%");
  await expect(
    page.locator(".reading-kpis article").filter({ hasText: "累计阅读" }),
  ).toContainText("80");
  await page.reload();
  await expect(page.getByText("E2E 阅读书")).toBeVisible();
  await expect(page.locator(".reading-book")).toContainText("40%");
});
