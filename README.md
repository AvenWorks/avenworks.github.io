# Aven Works

[访问个人主页 ↗](https://avenworks.github.io/) · [GitHub 个人资料](https://github.com/AvenWorks)

我是 Aven，独立开发者。这个仓库存放我的个人网站源码。点击首页的应用图标，可以切换作品介绍和界面示意图。

[![Aven Works 首页，当前选中 iDraw，白板上画着周末徒步路线](./assets/my-home.png)](https://avenworks.github.io/)

## 桌面作品

- **iDraw** — 基于 Excalidraw 的桌面笔记本，支持白板、笔记互链和全文搜索。
- **DevDock** — 在 Mac 上审阅 Bitbucket 代码变更、触发 Jenkins 构建并查看实时日志。
- **随译** — 用快捷键唤出中英翻译窗口，下载语言包后可离线使用。
- **[Codex Ball Lite](https://github.com/AvenWorks/codex-ball-lite)** — 在桌面查看 Codex 剩余额度和重置时间。

## 本地运行

网站使用 Vue 3、TypeScript、Vite 和 Tailwind CSS。建议使用与部署环境一致的 Node.js 22。

```sh
git clone https://github.com/AvenWorks/avenworks.github.io.git
cd avenworks.github.io
npm install
npm run dev
```

运行 `npm run build` 检查类型并构建到 `dist/`，再用 `npm run preview` 预览构建结果。推送到 `main` 后，GitHub Actions 会自动部署到 GitHub Pages。
