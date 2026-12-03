import { expect, test } from "@playwright/test";

test("published video metrics render in the analytics chart", async ({ page }) => {
  await page.goto("/content");
  await page.getByRole("button", { name: "新建内容" }).click();
  const dialog = page.getByRole("dialog", { name: "新建内容" });
  await dialog.getByLabel("标题").fill("视频数据图表");
  await dialog.getByLabel("平台").fill("B站");
  await dialog.getByRole("button", { name: "创建" }).click();

  await page.getByRole("main").getByText("视频数据图表").click();
  const drawer = page.getByRole("complementary", { name: "视频数据图表" });
  await drawer.getByLabel("阶段").selectOption("published");
  await drawer.getByLabel("播放量").fill("12000");
  await drawer.getByLabel("点赞").fill("600");
  await drawer.getByLabel("评论").fill("80");
  await drawer.getByLabel("分享").fill("30");
  await drawer.getByLabel("收藏").fill("100");
  await drawer.getByRole("button", { name: "立即保存" }).click();
  await drawer.getByRole("button", { name: "关闭详情" }).click();

  await page.getByRole("button", { name: "发布数据" }).click();
  await expect(
    page.getByRole("img", { name: "发布内容播放量图表" }),
  ).toBeVisible();
  await expect(page.getByText("平台播放分布")).toBeVisible();
  await expect(page.getByText("互动率")).toBeVisible();
});
