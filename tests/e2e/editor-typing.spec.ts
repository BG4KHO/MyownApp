import { expect, test } from "@playwright/test";

test("content editor accepts sustained multi-character edits", async ({ page }) => {
  await page.goto("/content");
  await page.getByRole("button", { name: "新建内容" }).click();
  const dialog = page.getByRole("dialog", { name: "新建内容" });
  await dialog.getByLabel("标题").fill("Initial content");
  await dialog.getByRole("button", { name: "创建" }).click();
  await page.getByRole("main").getByText("Initial content").click();

  const drawer = page.locator(".drawer-panel");
  const title = drawer.getByLabel("标题");
  await title.fill("");
  await title.pressSequentially("Revised content", { delay: 650 });
  await expect(title).toHaveValue("Revised content");
  await page.waitForTimeout(800);
  await expect(title).toHaveValue("Revised content");
});

test("reading editor accepts sustained multi-character edits", async ({ page }) => {
  await page.goto("/reading");
  await page.getByRole("button", { name: "添加书籍" }).first().click();
  const dialog = page.getByRole("dialog", { name: "添加书籍" });
  await dialog.getByLabel("书名").fill("Initial book");
  await dialog.getByRole("button", { name: "添加" }).click();

  const drawer = page.locator(".drawer-panel");
  const title = drawer.getByLabel("书名");
  await title.fill("");
  await title.pressSequentially("Revised book", { delay: 650 });
  await expect(title).toHaveValue("Revised book");
  await page.waitForTimeout(800);
  await expect(title).toHaveValue("Revised book");
});

test("development issue editor accepts sustained multi-character edits", async ({
  page,
}) => {
  await page.goto("/development");
  await page.getByRole("button", { name: "新建项目" }).click();
  let dialog = page.getByRole("dialog", { name: "新建开发项目" });
  await dialog.getByLabel("项目名称").fill("Typing project");
  await dialog.getByRole("button", { name: "创建" }).click();
  await page.getByRole("button", { name: "新建事项" }).click();
  dialog = page.getByRole("dialog", { name: "新建开发事项" });
  await dialog.getByLabel("事项标题").fill("Initial issue");
  await dialog.getByRole("button", { name: "创建" }).click();
  await page.getByText("Initial issue").click();

  const drawer = page.locator(".drawer-panel");
  const title = drawer.getByLabel("标题");
  await title.fill("");
  await title.pressSequentially("Revised issue", { delay: 650 });
  await expect(title).toHaveValue("Revised issue");
  await page.waitForTimeout(800);
  await expect(title).toHaveValue("Revised issue");
});
