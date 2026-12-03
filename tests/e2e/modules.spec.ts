import { expect, test } from "@playwright/test";

test("today items can be moved between periods and survive reload", async ({
  page,
}) => {
  await page.goto("/today");
  await page.getByLabel("新事项标题").fill("拖动验证事项");
  await page.getByRole("button", { name: "添加" }).click();

  const source = page.locator(".today-item-main").filter({
    hasText: "拖动验证事项",
  });
  const target = page.locator(".period-column").nth(1);
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  expect(sourceBox).not.toBeNull();
  expect(targetBox).not.toBeNull();

  await page.mouse.move(
    sourceBox!.x + sourceBox!.width / 2,
    sourceBox!.y + sourceBox!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(targetBox!.x + targetBox!.width / 2, targetBox!.y + 80, {
    steps: 12,
  });
  await page.mouse.up();

  await expect(target.getByText("拖动验证事项")).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".period-column").nth(1).getByText("拖动验证事项"),
  ).toBeVisible();
});

test("development project timer creates a persisted work log", async ({
  page,
}) => {
  await page.goto("/development");
  await page.getByRole("button", { name: "新建项目" }).click();
  let dialog = page.getByRole("dialog", { name: "新建开发项目" });
  await dialog.getByLabel("项目名称").fill("E2E 项目");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("button", { name: "新建事项" }).click();
  dialog = page.getByRole("dialog", { name: "新建开发事项" });
  await dialog.getByLabel("事项标题").fill("E2E 计时事项");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("button", { name: "列表" }).click();
  const issueRow = page.locator(".data-table tbody tr").filter({
    hasText: "E2E 计时事项",
  });
  await expect(issueRow.getByRole("cell").nth(3)).toHaveText("中");
  await expect(issueRow.getByRole("cell").nth(3)).not.toHaveText("medium");
  await page.getByRole("button", { name: "看板" }).click();
  await page.getByText("E2E 计时事项").click();

  const issueDrawer = page.getByRole("complementary", { name: "E2E 计时事项" });
  await issueDrawer.getByRole("button", { name: "开始计时" }).click();
  await page.waitForTimeout(1_100);
  await issueDrawer.getByRole("button", { name: "暂停计时" }).click();
  await issueDrawer.getByRole("button", { name: "关闭详情" }).click();
  await page.getByRole("button", { name: "开发日志" }).click();
  await expect(page.getByText("E2E 计时事项")).toBeVisible();
});

test("consulting follow-up and fitness sets complete their workflows", async ({
  page,
}) => {
  await page.goto("/consulting");
  await page.getByRole("button", { name: "新建客户" }).click();
  let dialog = page.getByRole("dialog", { name: "新建客户" });
  await dialog.getByLabel("客户名称").fill("E2E 客户");
  await dialog.getByRole("button", { name: "创建" }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "新建咨询项目" })
    .first()
    .click();
  dialog = page.getByRole("dialog", { name: "新建咨询项目" });
  await dialog.getByLabel("项目名称").fill("E2E 咨询项目");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("button", { name: "会议" }).click();
  await page.getByRole("button", { name: "新建会议" }).click();
  dialog = page.getByRole("dialog", { name: "新建会议" });
  await dialog.getByLabel("会议主题").fill("E2E 咨询会议");
  await dialog.getByRole("button", { name: "创建" }).click();
  await expect(page.getByText("E2E 咨询会议")).toBeVisible();

  await page.getByRole("button", { name: "跟进" }).click();
  await page.getByRole("button", { name: "新建跟进" }).click();
  dialog = page.getByRole("dialog", { name: "新建跟进" });
  await dialog.getByLabel("跟进内容").fill("E2E 咨询跟进");
  await dialog.getByRole("button", { name: "创建" }).click();
  await page.getByRole("button", { name: "加入今日" }).click();
  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /今日计划/ })
    .click();
  await expect(page.getByText("E2E 咨询跟进")).toBeVisible();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /健身计划/ })
    .click();
  await page.getByRole("button", { name: "动作库" }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "新增动作" })
    .first()
    .click();
  dialog = page.getByRole("dialog", { name: "新增动作" });
  await dialog.getByLabel("动作名称").fill("E2E 深蹲");
  await dialog.getByRole("button", { name: "创建" }).click();
  await page.getByRole("button", { name: "本周训练" }).click();
  await page.getByRole("main").getByRole("button", { name: "开始训练" }).first().click();
  dialog = page.getByRole("dialog", { name: "开始训练" });
  await dialog.getByLabel("训练名称").fill("E2E 下肢训练");
  await dialog.getByRole("button", { name: "开始" }).click();
  const sessionDrawer = page.getByRole("complementary", {
    name: "E2E 下肢训练",
  });
  await sessionDrawer.getByLabel("次数").fill("8");
  await sessionDrawer.getByLabel("重量 kg").fill("40");
  await sessionDrawer.getByRole("button", { name: "添加一组" }).click();
  await expect(sessionDrawer.getByText("40kg × 8")).toBeVisible();
  await sessionDrawer.getByRole("button", { name: "完成训练" }).click();
  await expect(sessionDrawer).not.toBeVisible();
  await expect(
    page.locator(".record-row").filter({ hasText: "E2E 下肢训练" }),
  ).toBeVisible();
});

test("diet grocery generation and game status persist", async ({ page }) => {
  await page.goto("/diet");
  await page.getByRole("button", { name: "食谱与偏好" }).click();
  await page.getByRole("button", { name: "新建食谱" }).click();
  let dialog = page.getByRole("dialog", { name: "新建食谱" });
  await dialog.getByLabel("食谱名称").fill("E2E 番茄饭");
  await dialog.getByLabel("食材，每行一个").fill("番茄\n米饭");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("button", { name: "本周餐单" }).click();
  await page.getByRole("button", { name: /添加餐食/ }).first().click();
  dialog = page.getByRole("dialog", { name: "添加餐食" });
  await dialog.getByLabel("餐食内容").fill("E2E 番茄饭");
  await dialog.getByLabel("关联食谱").selectOption({ label: "E2E 番茄饭" });
  await dialog.getByRole("button", { name: "保存" }).click();
  await page.getByRole("button", { name: "采购清单" }).click();
  await page.getByRole("button", { name: "从本周餐单生成" }).click();
  await expect(page.getByText("番茄")).toBeVisible();
  await expect(page.getByText("米饭")).toBeVisible();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /游戏娱乐/ })
    .click();
  await page.getByRole("main").getByRole("button", { name: "添加游戏" }).first().click();
  dialog = page.getByRole("dialog", { name: "添加游戏" });
  await dialog.getByLabel("游戏名称").fill("E2E 游戏");
  await dialog.getByLabel("平台").fill("PC");
  await dialog.getByRole("button", { name: "添加" }).click();
  await page.getByText("E2E 游戏").click();
  const gameDrawer = page.getByRole("complementary", { name: "E2E 游戏" });
  await gameDrawer.getByRole("button", { name: "标记下一款" }).click();
  await expect(
    gameDrawer.getByRole("button", { name: "下一次玩它" }),
  ).toBeVisible();
  await gameDrawer.getByLabel("本次游玩分钟").fill("45");
  await gameDrawer.getByRole("button", { name: "记录游玩" }).click();
  await expect(gameDrawer.getByText("45 分钟")).toBeVisible();
});

test("search, full export and restore work from the browser", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "快速备忘" }).click();
  let capture = page.getByRole("dialog", { name: "快速备忘" });
  await capture
    .getByRole("textbox", { name: "快速备忘内容" })
    .fill("备份保留项");
  await capture.getByRole("button", { name: "保存到收件箱" }).click();

  await page.getByRole("button", { name: "全局搜索" }).click();
  const search = page.getByRole("dialog", { name: "全局搜索" });
  await search.getByLabel("搜索所有记录").fill("备份保留项");
  await expect(search.getByText("备份保留项")).toBeVisible();
  await search.getByRole("button", { name: "关闭" }).click();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /数据与设置/ })
    .click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出完整备份" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();

  await page.getByRole("button", { name: "快速备忘" }).click();
  capture = page.getByRole("dialog", { name: "快速备忘" });
  await capture
    .getByRole("textbox", { name: "快速备忘内容" })
    .fill("导出后新增项");
  await capture.getByRole("button", { name: "保存到收件箱" }).click();

  await page.locator('input[type="file"]').setInputFiles(path!);
  await expect(page.getByText("准备恢复备份")).toBeVisible();
  await page.getByRole("button", { name: "确认覆盖当前数据" }).click();
  await page.getByRole("button", { name: /^收件箱/ }).click();
  const inbox = page.getByRole("dialog", { name: "收件箱" });
  await expect(inbox).toContainText("备份保留项");
  await expect(inbox).not.toContainText("导出后新增项");
});
