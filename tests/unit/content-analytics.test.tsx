import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { analyzeContent } from "../../src/domain/content/analytics";
import { baseRecord, type ContentItem } from "../../src/domain/types";
import { ContentAnalyticsChart } from "../../src/features/content/ContentAnalyticsChart";

function content(
  title: string,
  platform: string,
  stage: ContentItem["stage"],
  metrics: Partial<
    Pick<
      ContentItem,
      "viewCount" | "likeCount" | "commentCount" | "shareCount" | "favoriteCount"
    >
  >,
): ContentItem {
  return {
    ...baseRecord(),
    title,
    platform,
    format: "视频",
    stage,
    hook: "",
    outline: "",
    body: "",
    materials: "",
    plannedPublishDate: null,
    publishedAt: stage === "published" ? new Date().toISOString() : null,
    metrics: "",
    retrospective: "",
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    shareCount: 0,
    favoriteCount: 0,
    ...metrics,
  };
}

describe("content analytics", () => {
  it("aggregates published content and ranks platforms by views", () => {
    const analytics = analyzeContent([
      content("视频一", "B站", "published", {
        viewCount: 1000,
        likeCount: 100,
        commentCount: 20,
        shareCount: 10,
        favoriteCount: 30,
      }),
      content("视频二", "B站", "published", {
        viewCount: 500,
        likeCount: 40,
      }),
      content("草稿", "抖音", "draft", { viewCount: 9999 }),
    ]);

    expect(analytics.publishedCount).toBe(2);
    expect(analytics.totals).toEqual({
      views: 1500,
      likes: 140,
      comments: 20,
      shares: 10,
      favorites: 30,
    });
    expect(analytics.engagementRate).toBeCloseTo(200 / 1500);
    expect(analytics.platformViews).toEqual([{ platform: "B站", views: 1500 }]);
    expect(analytics.rankedContent[0].title).toBe("视频一");
  });

  it("renders an accessible chart with one bar per published item", () => {
    const analytics = analyzeContent([
      content("视频一", "B站", "published", { viewCount: 1000 }),
      content("视频二", "抖音", "published", { viewCount: 500 }),
    ]);
    const { container } = render(
      <ContentAnalyticsChart analytics={analytics} />,
    );

    expect(
      screen.getByRole("img", { name: "发布内容播放量图表" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("rect.chart-bar")).toHaveLength(2);
    expect(screen.getByText("平台播放分布")).toBeInTheDocument();
  });
});
