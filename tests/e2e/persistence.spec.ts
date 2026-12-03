import { chromium, expect, test } from "@playwright/test";

test("data survives a browser process restart", async ({ browser }, testInfo) => {
  void browser;
  const profile = testInfo.outputPath("edge-profile");
  const launchOptions = {
    channel: "msedge",
    headless: true,
    viewport: { width: 1280, height: 720 },
  } as const;

  let context = await chromium.launchPersistentContext(profile, launchOptions);
  let page = context.pages()[0] ?? (await context.newPage());
  await page.goto("http://127.0.0.1:5173/");
  await page.getByRole("button", { name: "快速备忘" }).click();
  const capture = page.getByRole("dialog", { name: "快速备忘" });
  await capture
    .getByRole("textbox", { name: "快速备忘内容" })
    .fill("浏览器重启后仍存在");
  await capture.getByRole("button", { name: "保存到收件箱" }).click();
  await expect(capture).not.toBeVisible();
  await context.close();

  context = await chromium.launchPersistentContext(profile, launchOptions);
  page = context.pages()[0] ?? (await context.newPage());
  await page.goto("http://127.0.0.1:5173/");
  await page.getByRole("button", { name: /^收件箱/ }).click();
  await expect(
    page.getByRole("dialog", { name: "收件箱" }),
  ).toContainText("浏览器重启后仍存在");
  await context.close();
});

test("invalid import is rejected and clear-all requires two confirmations", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "快速备忘" }).click();
  const capture = page.getByRole("dialog", { name: "快速备忘" });
  await capture
    .getByRole("textbox", { name: "快速备忘内容" })
    .fill("无效导入时保留");
  await capture.getByRole("button", { name: "保存到收件箱" }).click();

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: /数据与设置/ })
    .click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{invalid json}"),
  });
  await expect(page.getByText("备份文件不是有效的 JSON")).toBeVisible();

  await page.getByRole("button", { name: "清空全部数据" }).click();
  await page.getByRole("button", { name: "继续" }).click();
  await page.getByRole("button", { name: "彻底清空" }).click();
  await page.getByRole("button", { name: /^收件箱/ }).click();
  const inbox = page.getByRole("dialog", { name: "收件箱" });
  await expect(inbox).toContainText("收件箱是空的");
});
