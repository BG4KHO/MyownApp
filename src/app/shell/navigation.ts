export interface NavigationItem {
  to: string;
  label: string;
  shortLabel: string;
}

export const navigationItems: NavigationItem[] = [
  { to: "/", label: "首页总览", shortLabel: "首页" },
  { to: "/today", label: "今日计划", shortLabel: "计划" },
  { to: "/content", label: "自媒体", shortLabel: "内容" },
  { to: "/development", label: "开发工作", shortLabel: "开发" },
  { to: "/consulting", label: "咨询工作", shortLabel: "咨询" },
  { to: "/fitness", label: "健身计划", shortLabel: "健身" },
  { to: "/diet", label: "饮食计划", shortLabel: "饮食" },
  { to: "/games", label: "游戏娱乐", shortLabel: "游戏" },
  { to: "/reading", label: "阅读", shortLabel: "阅读" },
  { to: "/data", label: "数据与设置", shortLabel: "数据" },
];
