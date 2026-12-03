export interface NavigationItem {
  to: string;
  label: string;
  shortLabel: string;
  icon:
    | "home"
    | "calendar"
    | "content"
    | "code"
    | "briefcase"
    | "fitness"
    | "diet"
    | "game"
    | "book"
    | "settings";
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    label: "日常",
    items: [
      { to: "/", label: "首页总览", shortLabel: "首页", icon: "home" },
      { to: "/today", label: "今日计划", shortLabel: "计划", icon: "calendar" },
    ],
  },
  {
    label: "工作",
    items: [
      { to: "/content", label: "自媒体", shortLabel: "内容", icon: "content" },
      { to: "/development", label: "开发工作", shortLabel: "开发", icon: "code" },
      { to: "/consulting", label: "咨询工作", shortLabel: "咨询", icon: "briefcase" },
    ],
  },
  {
    label: "生活",
    items: [
      { to: "/fitness", label: "健身计划", shortLabel: "健身", icon: "fitness" },
      { to: "/diet", label: "饮食计划", shortLabel: "饮食", icon: "diet" },
      { to: "/games", label: "游戏娱乐", shortLabel: "游戏", icon: "game" },
      { to: "/reading", label: "阅读", shortLabel: "阅读", icon: "book" },
    ],
  },
  {
    label: "系统",
    items: [
      { to: "/data", label: "数据与设置", shortLabel: "数据", icon: "settings" },
    ],
  },
];

export const navigationItems = navigationGroups.flatMap((group) => group.items);
