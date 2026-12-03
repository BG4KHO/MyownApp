import { expect, test } from "@playwright/test";

test("consulting client can be deleted with confirmation", async ({ page }) => {
  await page.goto("/consulting");
  await page.getByRole("button", { name: "新建客户" }).click();
  const dialog = page.getByRole("dialog", { name: "新建客户" });
  await dialog.getByLabel("客户名称").fill("待删除客户端");
  await dialog.getByRole("button", { name: "创建" }).click();
  await expect(page.getByText("待删除客户端")).toBeVisible();

  await page.getByRole("button", { name: "删除待删除客户端" }).click();
  await expect(
    page.getByRole("dialog", { name: "删除待删除客户端？" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "确认删除" }).click();

  await expect(
    page.getByRole("dialog", { name: "删除待删除客户端？" }),
  ).not.toBeVisible();
  await expect(
    page.locator(".client-row").filter({ hasText: "待删除客户端" }),
  ).toHaveCount(0);
  await expect(page.getByText("还没有客户")).toBeVisible();
});

test("consulting projects are shown as visible switchable cards", async ({
  page,
}) => {
  await page.goto("/consulting");
  await page.getByRole("button", { name: "新建客户" }).click();
  let dialog = page.getByRole("dialog", { name: "新建客户" });
  await dialog.getByLabel("客户名称").fill("多项目客户");
  await dialog.getByRole("button", { name: "创建" }).click();

  for (const name of ["品牌咨询", "年度顾问"]) {
    await page
      .getByRole("main")
      .getByRole("button", { name: "新建咨询项目" })
      .first()
      .click();
    dialog = page.getByRole("dialog", { name: "新建咨询项目" });
    await dialog.getByLabel("项目名称").fill(name);
    await dialog.getByRole("button", { name: "创建" }).click();
  }

  await expect(page.locator(".engagement-card")).toHaveCount(2);
  await expect(page.locator(".engagement-card").filter({ hasText: "品牌咨询" })).toBeVisible();
  await expect(page.locator(".engagement-card").filter({ hasText: "年度顾问" })).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "选择咨询项目" }),
  ).toHaveCount(0);
});
