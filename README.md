# 个人生活工作台

一个只在当前电脑浏览器中运行的个人生活工作台。数据保存在浏览器 IndexedDB 中，不登录、不联网、不使用云数据库。

包含首页、今日计划、自媒体、开发、咨询、健身、饮食、游戏、阅读和数据设置模块，支持首页今日进度、可编辑工作台名称、Liquid Glass / Notion / Neo-Brutalism 三套界面风格、完整本地备份与恢复。

完整需求见 [PRD.md](./PRD.md)。

## 本地启动

需要 Node.js 20 或更高版本。首次使用：

```powershell
npm install
npm run dev
```

浏览器打开：

```text
http://127.0.0.1:5173
```

必须始终使用这个地址。`localhost`、其他端口和直接双击 `index.html` 都可能被浏览器视为不同数据空间。

在 Codex 桌面环境中如果没有系统 Node，可以双击 `start.cmd`。它会启动本地服务并自动打开默认浏览器；也可以在终端运行：

```powershell
.\start.cmd
```

如果浏览器没有自动出现，请手动打开 `http://127.0.0.1:5173`。启动失败时窗口会保留并提示查看 `startup.log`。

## 数据

- 主数据保存在当前浏览器 IndexedDB 的 `hlee-personal-workbench` 数据库。
- “数据与设置”页面可导出完整 JSON 备份并覆盖恢复。
- 普通删除会进入回收站。
- 清理浏览器站点数据会删除本地数据库，请定期导出备份。

## 验证

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

端到端测试使用本机 Microsoft Edge，并固定使用 `http://127.0.0.1:5173`。
