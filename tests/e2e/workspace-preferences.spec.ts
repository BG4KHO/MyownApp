import { expect, test } from "@playwright/test";

test("home shows today's completion progress", async ({ page }) => {
  await page.goto("/today");
  for (const title of ["进度事项一", "进度事项二"]) {
    const input = page.getByLabel("新事项标题");
    await input.fill(title);
    await page.getByRole("button", { name: "添加" }).click();
    await expect(page.getByText(title)).toBeVisible();
    await expect(input).toHaveValue("");
  }

  const first = page.locator(".today-item").filter({ hasText: "进度事项一" });
  await first.getByRole("button", { name: "完成事项" }).click();
  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "首页总览" })
    .click();

  await expect(
    page.getByRole("progressbar", { name: "今日任务完成百分比" }),
  ).toHaveAttribute("aria-valuenow", "50");
  await expect(page.getByText("已完成 1 / 2 项")).toBeVisible();
});

test("sidebar groups modules and workspace name is editable", async ({ page }) => {
  await page.goto("/");
  const groups = page.locator(".nav-group-label");
  await expect(groups).toHaveText(["日常", "工作", "生活", "系统"]);

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "数据与设置" })
    .click();
  const nameInput = page.getByLabel("工作台名称");
  await nameInput.fill("木子工作台");
  await nameInput.press("Tab");

  await expect(page.locator(".brand strong")).toHaveText("木子工作台");
  await expect(page).toHaveTitle(/木子工作台/);
  await page.reload();
  await expect(page.locator(".brand strong")).toHaveText("木子工作台");
});
