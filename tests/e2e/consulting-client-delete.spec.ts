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
