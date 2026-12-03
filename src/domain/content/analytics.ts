import type { ContentItem } from "../types";

export interface ContentAnalytics {
  publishedCount: number;
  totals: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    favorites: number;
  };
  engagementRate: number;
  platformViews: Array<{ platform: string; views: number }>;
  rankedContent: Array<{
    id: string;
    title: string;
    platform: string;
    views: number;
  }>;
}

export function analyzeContent(items: ContentItem[]): ContentAnalytics {
  const published = items.filter(
    (item) => item.stage === "published" && !item.deletedAt,
  );
  const totals = published.reduce(
    (sum, item) => ({
      views: sum.views + (item.viewCount ?? 0),
      likes: sum.likes + (item.likeCount ?? 0),
      comments: sum.comments + (item.commentCount ?? 0),
      shares: sum.shares + (item.shareCount ?? 0),
      favorites: sum.favorites + (item.favoriteCount ?? 0),
    }),
    { views: 0, likes: 0, comments: 0, shares: 0, favorites: 0 },
  );
  const engagements =
    totals.likes + totals.comments + totals.shares + totals.favorites;
  const platformMap = new Map<string, number>();
  for (const item of published) {
    platformMap.set(
      item.platform,
      (platformMap.get(item.platform) ?? 0) + (item.viewCount ?? 0),
    );
  }
  return {
    publishedCount: published.length,
    totals,
    engagementRate: totals.views ? engagements / totals.views : 0,
    platformViews: [...platformMap.entries()]
      .map(([platform, views]) => ({ platform, views }))
      .sort((a, b) => b.views - a.views),
    rankedContent: published
      .map((item) => ({
        id: item.id,
        title: item.title,
        platform: item.platform,
        views: item.viewCount ?? 0,
      }))
      .sort((a, b) => b.views - a.views),
  };
}
