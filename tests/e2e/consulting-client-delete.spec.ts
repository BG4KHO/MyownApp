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
  const clientFont = await page.locator(".client-select strong").evaluate(
    (element) => {
      const style = getComputedStyle(element);
      return `${style.fontSize}|${style.fontWeight}|${style.fontFamily}`;
    },
  );
  const projectFont = await page
    .locator(".engagement-card strong")
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return `${style.fontSize}|${style.fontWeight}|${style.fontFamily}`;
    });
  expect(clientFont).toBe(projectFont);
  expect(clientFont).toMatch(/^13px\|600\|/);
  const clientSectionStyle = await page
    .locator(".client-list > header")
    .evaluate((element) => {
      const sectionStyle = getComputedStyle(element);
      const subtitleStyle = getComputedStyle(
        document.querySelector(".client-select small")!,
      );
      return {
        fontSize: Number.parseFloat(sectionStyle.fontSize),
        subtitleSize: Number.parseFloat(subtitleStyle.fontSize),
        color: sectionStyle.color,
        subtitleColor: subtitleStyle.color,
      };
    });
  expect(clientSectionStyle.fontSize).toBeGreaterThan(
    clientSectionStyle.subtitleSize,
  );
  expect(clientSectionStyle.color).not.toBe(clientSectionStyle.subtitleColor);
});

test("consulting clients and projects can be edited and deleted", async ({
  page,
}) => {
  await page.goto("/consulting");
  await page.getByRole("button", { name: "新建客户" }).click();
  let dialog = page.getByRole("dialog", { name: "新建客户" });
  await dialog.getByLabel("客户名称").fill("原客户名称");
  await dialog.getByLabel("联系方式").fill("13800000000");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("button", { name: "修改客户原客户名称" }).click();
  dialog = page.getByRole("dialog", { name: "修改客户" });
  await dialog.getByLabel("客户名称").fill("更新后的客户");
  await dialog.getByLabel("联系方式").fill("13900000000");
  await dialog.getByLabel("客户备注").fill("客户备注已更新");
  await dialog.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText("更新后的客户")).toBeVisible();
  await expect(page.getByText("原客户名称")).not.toBeVisible();

  for (const name of ["项目一", "项目二"]) {
    await page
      .getByRole("main")
      .getByRole("button", { name: "新建咨询项目" })
      .first()
      .click();
    dialog = page.getByRole("dialog", { name: "新建咨询项目" });
    await dialog.getByLabel("项目名称").fill(name);
    await dialog.getByRole("button", { name: "创建" }).click();
  }

  await page.getByRole("button", { name: "修改咨询项目项目一" }).click();
  dialog = page.getByRole("dialog", { name: "修改咨询项目" });
  await dialog.getByLabel("项目名称").fill("更新后的项目");
  await dialog.getByLabel("项目阶段").selectOption("delivery");
  await dialog.getByLabel("收款状态").selectOption("paid");
  await dialog.getByLabel("下一步行动").fill("提交最终交付");
  await dialog.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText("更新后的项目")).toBeVisible();

  await page.getByRole("button", { name: "删除项目二" }).click();
  await page.getByRole("button", { name: "确认删除" }).click();
  await expect(
    page.locator(".engagement-card").filter({ hasText: "项目二" }),
  ).toHaveCount(0);
  await expect(
    page.locator(".engagement-card").filter({ hasText: "更新后的项目" }),
  ).toBeVisible();
});
