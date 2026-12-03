import { expect, test } from "@playwright/test";

test("desktop shell loads every page without external requests", async ({
  page,
}) => {
  const external: string[] = [];
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
      external.push(request.url());
    }
  });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (["127.0.0.1", "localhost"].includes(url.hostname)) {
      await route.continue();
    } else {
      await route.abort();
    }
  });

  await page.goto("/");
  const pages = [
    ["首页总览", "今天，从最重要的事情开始"],
    ["今日计划", "今日计划"],
    ["自媒体", "自媒体"],
    ["开发工作", "开发工作"],
    ["咨询工作", "咨询工作"],
    ["健身计划", "健身计划"],
    ["饮食计划", "饮食计划"],
    ["游戏娱乐", "游戏娱乐"],
    ["阅读", "阅读"],
    ["数据与设置", "数据与设置"],
  ] as const;

  for (const [navigation, heading] of pages) {
    await page
      .getByRole("navigation", { name: "主导航" })
      .getByRole("link", { name: new RegExp(navigation) })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }

  expect(external).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("quick capture persists, converts and reaches the home focus", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "快速备忘" }).click();
  const capture = page.getByRole("dialog", { name: "快速备忘" });
  await capture.getByRole("textbox", { name: "快速备忘内容" }).fill(
    "E2E 持久化备忘",
  );
  await capture.getByRole("button", { name: "保存到收件箱" }).click();
  await expect(capture).not.toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /^收件箱/ }).click();
  const inbox = page.getByRole("dialog", { name: "收件箱" });
  await expect(inbox).toContainText("E2E 持久化备忘");
  await inbox.getByRole("button", { name: "转为今日安排" }).click();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /今日计划/ })
    .click();
  const todayItem = page.locator(".today-item").filter({
    hasText: "E2E 持久化备忘",
  });
  await expect(todayItem).toBeVisible();
  await page.getByRole("button", { name: "设为今日重点" }).click();
  await expect(
    page.getByRole("button", { name: "取消今日重点" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".today-item").filter({ hasText: "E2E 持久化备忘" }),
  ).toBeVisible();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /首页总览/ })
    .click();
  await expect(
    page.locator(".focus-list").getByText("E2E 持久化备忘"),
  ).toBeVisible();
});

test("module creation surfaces in home summaries and survives reload", async ({
  page,
}) => {
  await page.goto("/content");
  await page.getByRole("button", { name: "新建内容" }).click();
  let dialog = page.getByRole("dialog", { name: "新建内容" });
  await dialog.getByLabel("标题").fill("首页内容摘要");
  await dialog.getByLabel("平台").fill("公众号");
  await dialog.getByRole("button", { name: "创建" }).click();
  await expect(page.getByText("首页内容摘要")).toBeVisible();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /游戏娱乐/ })
    .click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "添加游戏" })
    .first()
    .click();
  dialog = page.getByRole("dialog", { name: "添加游戏" });
  await dialog.getByLabel("游戏名称").fill("首页游戏摘要");
  await dialog.getByLabel("平台").fill("PC");
  await dialog.getByRole("button", { name: "添加" }).click();
  await expect(page.getByText("首页游戏摘要")).toBeVisible();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /首页总览/ })
    .click();
  await expect(page.getByText("首页内容摘要")).toBeVisible();
  await expect(page.getByText("首页游戏摘要")).toBeVisible();
  await page.reload();
  await expect(page.getByText("首页内容摘要")).toBeVisible();
  await expect(page.getByText("首页游戏摘要")).toBeVisible();
});
