import type { ContentAnalytics } from "../../domain/content/analytics";
import { EmptyState } from "../../shared/components/EmptyState";

const numberFormatter = new Intl.NumberFormat("zh-CN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function ContentAnalyticsChart({
  analytics,
}: {
  analytics: ContentAnalytics;
}) {
  if (!analytics.publishedCount) {
    return (
      <EmptyState
        title="还没有可统计的发布数据"
        description="把内容推进到“已发布”，并在详情中填写播放与互动数据。"
      />
    );
  }

  const top = analytics.rankedContent.slice(0, 8);
  const maxViews = Math.max(1, ...top.map((item) => item.views));
  const chartHeight = Math.max(190, top.length * 38 + 34);

  return (
    <div className="analytics-dashboard">
      <div className="analytics-kpis">
        {[
          ["播放", analytics.totals.views],
          ["点赞", analytics.totals.likes],
          ["评论", analytics.totals.comments],
          ["分享", analytics.totals.shares],
          ["收藏", analytics.totals.favorites],
        ].map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{numberFormatter.format(Number(value))}</strong>
          </article>
        ))}
        <article className="accent">
          <span>互动率</span>
          <strong>{(analytics.engagementRate * 100).toFixed(1)}%</strong>
        </article>
      </div>

      <section className="analytics-panel">
        <header>
          <div>
            <span className="eyebrow">CONTENT RANKING</span>
            <h2>发布内容播放量</h2>
          </div>
          <span>{analytics.publishedCount} 条已发布</span>
        </header>
        <svg
          aria-label="发布内容播放量图表"
          className="analytics-chart"
          role="img"
          viewBox={`0 0 760 ${chartHeight}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const x = 165 + ratio * 535;
            return (
              <g key={ratio}>
                <line
                  className="chart-grid-line"
                  x1={x}
                  x2={x}
                  y1={12}
                  y2={chartHeight - 24}
                />
                <text className="chart-axis-label" x={x} y={chartHeight - 7}>
                  {numberFormatter.format(Math.round(maxViews * ratio))}
                </text>
              </g>
            );
          })}
          {top.map((item, index) => {
            const y = 19 + index * 38;
            const width = Math.max(2, (item.views / maxViews) * 520);
            return (
              <g key={item.id}>
                <title>{`${item.title}：${item.views} 次播放`}</title>
                <text className="chart-item-label" x={0} y={y + 15}>
                  {item.title.length > 15 ? `${item.title.slice(0, 15)}…` : item.title}
                </text>
                <rect
                  className="chart-bar"
                  height={22}
                  rx={5}
                  width={width}
                  x={165}
                  y={y}
                />
                <text className="chart-value-label" x={Math.min(700, 171 + width)} y={y + 15}>
                  {numberFormatter.format(item.views)}
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      <section className="analytics-panel">
        <header>
          <div>
            <span className="eyebrow">PLATFORM MIX</span>
            <h2>平台播放分布</h2>
          </div>
        </header>
        <div className="platform-bars">
          {analytics.platformViews.map((item) => (
            <div key={item.platform}>
              <span>{item.platform}</span>
              <div>
                <i
                  style={{
                    width: `${
                      analytics.totals.views
                        ? (item.views / analytics.totals.views) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <strong>{numberFormatter.format(item.views)}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
