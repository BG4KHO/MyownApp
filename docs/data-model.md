# 数据模型 v2

业务主数据保存在浏览器 IndexedDB 数据库 `hlee-personal-workbench` 中。

## 通用字段

所有领域记录包含：

- `id`：稳定的 UUID。
- `createdAt`、`updatedAt`：ISO 时间字符串。
- `archivedAt`：归档时间。
- `deletedAt`：软删除时间。

归档与软删除默认从普通列表中隐藏，但保留在数据库和备份中。

## 数据表

| 领域 | 表 |
| --- | --- |
| 收件箱与今日 | `inbox`、`todayItems`、`dailyReviews` |
| 自媒体 | `contentItems` |
| 开发 | `devProjects`、`devIssues`、`workSessions` |
| 咨询 | `consultingClients`、`consultingEngagements`、`consultingMeetings`、`consultingDeliverables`、`consultingFollowUps`、`consultingTimeEntries` |
| 健身 | `fitnessPlans`、`exercises`、`fitnessSessions`、`workoutSets`、`bodyMetrics` |
| 饮食 | `recipes`、`mealEntries`、`groceryItems`、`waterLogs` |
| 游戏 | `games`、`gameSessions` |
| 阅读 | `readingBooks`、`readingProgress`、`readingNotes` |
| 应用 | `settings`、`appMeta` |

## 关系原则

- 今日事项使用 `sourceKind`、`sourceId` 引用来源模块，不复制来源记录。
- 会议行动项使用 `meetingId` 关联会议，并可通过 `todayItemId` 关联今日事项。
- 训练动作组通过 `sessionId` 关联训练记录。
- 游玩记录通过 `gameId` 关联游戏。
- 阅读进度日志和读书笔记通过 `bookId` 关联书籍。
- 饮食餐次可关联本地食谱。

日期型字段使用 `YYYY-MM-DD`，时间点使用 ISO 字符串，避免本地时区造成跨日错误。
