# 个人数字花园（Astro 7 + Cloudflare Pages + D1）

一座面向长期写作与工程沉淀的 **零运维成本** 个人数字花园网站。全站采用 **「95% 静态内容 + 5% 边缘算力」** 架构：绝大多数页面由 Astro 7 静态预渲染且零框架 JavaScript，仅在文章阅读量/点赞统计与联系表单处按需水合 React 19 交互群岛，并由同域 Cloudflare Pages Functions 写入 Cloudflare D1 边缘 SQLite 数据库。

在线仓库：`https://github.com/STY798/digital-garden-demo01`

---

## 核心特性

- **静态优先与 Islands 群岛架构**：首页、文章列表、项目、关于、近况、装备、404 页面 100% 静态 HTML + 内联 CSS，首屏无前端框架运行时负担。
- **双主题编辑排版系统**：默认支持 Obsidian Charcoal（深色黑曜石）与 Warm Alabaster（浅色暖纸白）双主题切换，内联无闪烁（No-FOUC）初始化脚本，搭配本地自托管 Plus Jakarta Sans 与 JetBrains Mono 字体。
- **边缘数据库实时交互（Cloudflare D1）**：
  - `GET / POST /api/stats`：原子递增文章阅读量、全站总浏览量与点赞数；本地无 D1 绑定时自动进入 `fallback` 演示模式，绝不报错崩溃。
  - `POST /api/contact`：内置隐藏蜜罐（Honeypot）防机器人字段与严格参数校验，留言直存 D1 `contact_messages` 表。
- **构建期自动 OG 社交卡片**：通过 `satori` + `@resvg/resvg-js` 在构建时自动为每个页面与每篇文章生成 1200×630 高清 PNG（`/og/home.png`、`/og/blog/...png`），无需无头浏览器。
- **完备的 SEO 与 AI 检索友好（GEO）**：内置 `robots.txt`、`sitemap-index.xml`、JSON-LD 结构化数据、RSS 2.0 订阅源（`/rss.xml`）以及面向 AI 爬虫的 `/llms.txt` 全站目录。

---

## 技术栈总览

| 层级 | 技术选型 | 说明 |
| --- | --- | --- |
| 前端框架 | Astro 7 + MDX | 静态优先预渲染、Content Layer 内容集合 |
| 交互群岛 | React 19 | 仅用于 `ArticleStats`（`client:visible`）与 `ContactForm`（`client:load`） |
| 边缘 API | Cloudflare Pages Functions | `functions/api/stats.ts`、`functions/api/contact.ts` |
| 边缘数据库 | Cloudflare D1（SQLite） | `page_stats`（访问/点赞）与 `contact_messages`（联系留言） |
| OG 图片生成 | Satori + Resvg | 构建时零浏览器生成 1200×630 PNG 社交预览图 |
| SEO / GEO | `@astrojs/sitemap` + `@astrojs/rss` | 自动生成 Sitemap、RSS、Robots 与 `llms.txt` |

---

## 目录结构

```text
digital-garden-demo01/
├── astro.config.mjs              # Astro 7 静态构建、站点域名与集成配置
├── wrangler.toml                 # Cloudflare Pages 与 D1 绑定配置模板
├── db/
│   └── schema.sql                # Cloudflare D1 幂等建表脚本
├── docs/
│   └── cloudflare-deploy-guide.md # Cloudflare 零成本部署手把手指南（方式 A）
├── functions/
│   ├── tsconfig.json             # Pages Functions 独立 TypeScript 类型检查配置
│   └── api/
│       ├── stats.ts              # GET/POST /api/stats 阅读与点赞边缘接口
│       └── contact.ts            # POST /api/contact 联系表单与蜜罐校验接口
├── public/
│   └── favicon.svg               # 站点矢量图标
└── src/
    ├── config/
    │   └── site.ts               # 全站身份信息、导航、项目、关于/近况/装备配置中心
    ├── content.config.ts         # Astro 7 Content Layer 集合定义与校验 Schema
    ├── content/blog/             # MDX 博客文章目录（新增文章放这里）
    ├── layouts/
    │   └── BaseLayout.astro      # 全局 HTML 骨架、SEO Meta、双主题与极简交互脚本
    ├── components/
    │   ├── Header.astro          # 悬浮胶囊导航栏与主题切换（零 React）
    │   ├── Footer.astro          # 页脚链接与全站浏览量展示（零 React）
    │   ├── PostCard.astro        # 文章卡片组件
    │   ├── ProjectCard.astro     # 项目卡片组件
    │   ├── ArticleStats.tsx      # 文章阅读量与点赞 React 交互群岛
    │   └── ContactForm.tsx       # 蜜罐防垃圾联系表单 React 交互群岛
    ├── lib/
    │   ├── posts.ts              # 文章排序、阅读时长估算、标签聚合与日期格式化
    │   └── og.ts                 # Satori + Resvg 构建期 OG 图片渲染器
    ├── styles/
    │   ├── tokens.css            # 深浅双主题色彩、字号与间距变量
    │   ├── global.css            # 全局基础样式与布局类
    │   └── prose.css             # MDX 长文排版样式
    └── pages/
        ├── index.astro           # 首页（零框架 JS）
        ├── blog/index.astro      # 文章列表与标签筛选
        ├── blog/[...slug].astro  # 文章详情、目录 TOC 与互动统计
        ├── projects.astro        # 项目展示页
        ├── about.astro           # 关于页面
        ├── now.astro             # 近况页面
        ├── uses.astro            # 装备清单页面
        ├── contact.astro         # 联系页面
        ├── 404.astro             # 自定义 404 页面
        ├── og/[...slug].png.ts   # 构建期动态生成所有页面与文章的 OG PNG
        ├── robots.txt.ts         # 动态输出含绝对 Sitemap 地址的 robots.txt
        ├── rss.xml.ts            # RSS 2.0 订阅源
        └── llms.txt.ts           # 面向 AI 检索的 GEO 目录端点
```

---

## 本地开发常用命令

确保本机已安装 Node.js 22+ 与 `pnpm`：

```bash
# 安装依赖
pnpm install

# 启动本地开发服务器（热更新预览，API 自动降级为本地演示模式）
pnpm dev

# 全量类型检查（同时校验 Astro 页面与 Cloudflare Pages Functions）
pnpm check

# 生产构建（输出静态站点、OG 图片、Sitemap、RSS 与 llms.txt 到 dist/）
pnpm build

# 本地预览生产构建产物
pnpm preview
```

> 本地运行 `pnpm dev` 时，Astro 开发服务器不会托管 `functions/` 目录；前端组件与接口均已做好优雅降级，页面和交互仍可顺畅预览。部署至 Cloudflare Pages 并绑定 D1 后，`/api/stats` 与 `/api/contact` 将自动切换为真实边缘数据库模式（`"mode": "d1"`）。

---

## 如何个性化替换为你的信息

1. **编辑全站配置中心 `src/config/site.ts`**：
   - 修改 `SITE` 中的站点名称（`name`）、昵称（`author` / `authorEn`）、头像缩写（`avatarInitials`）、个人简介（`tagline` / `description`）、邮箱（`email`）和社交链接（`socials`）。
   - `SITE.ogDefaultTitle` 与 `SITE.ogDefaultSubtitle` 请保留英文，确保构建期 Satori 渲染 1200×630 PNG 卡片时字体完整清晰。
   - 按需编辑 `PROJECTS`、`ABOUT_DATA`、`NOW_DATA`、`USES_DATA`。
2. **更新最终域名**：
   - 如果后续绑定了自定义域名或更改了 `*.pages.dev` 项目名，请同步更新 `src/config/site.ts` 中的 `SITE.url` 与 `astro.config.mjs` 中的 `site` 字段。
3. **可选替换图标**：
   - 修改 `public/favicon.svg` 即可更换浏览器标签页图标。

---

## 日常三步发文工作流

1. **新建文章文件**：在 `src/content/blog/` 目录下新建一个英文短横线命名的 `.mdx` 文件，例如 `src/content/blog/my-new-note.mdx`。
2. **填写文章元信息（Frontmatter）并撰写正文**：

```markdown
---
title: "你的中文文章标题"
ogTitle: "Your English OG Card Title"
description: "一句话摘要，用于列表卡片、SEO 描述、RSS 与 llms.txt。"
pubDate: 2026-12-28
tags:
  - Astro
  - 工程笔记
draft: false
featured: false
---

在这里直接用 Markdown 或 MDX 写作正文，使用 `##` 与 `###` 标题会自动生成文章目录（TOC）。
```

3. **提交并推送到 GitHub**：

```bash
git add src/content/blog/my-new-note.mdx
git commit -m "post: publish my new note"
git push
```

推送后约 1 分钟，Cloudflare Pages 会自动完成构建、生成该文章专属的 `/og/blog/my-new-note.png` 社交卡片、更新 Sitemap / RSS / `llms.txt` 并发布至全球边缘节点。

---

## 部署到 Cloudflare Pages + D1

无需购买服务器，全程可在 Cloudflare 网页控制台零命令行完成（推荐方式 A）：

1. 在 Cloudflare Dashboard 创建名为 `garden-db` 的 D1 数据库；
2. 在 D1 Console 中粘贴执行 `db/schema.sql` 初始化数据表；
3. 在 Cloudflare Pages 导入 GitHub 仓库 `STY798/digital-garden-demo01`（构建命令 `pnpm run build`，输出目录 `dist`，环境变量 `NODE_VERSION=22`）；
4. 在 Pages 项目 `Settings -> Bindings` 绑定 D1 数据库（变量名 `DB` -> `garden-db`）并重新部署。

完整图文级操作步骤、域名配置说明与上线验收清单，请查看：[Cloudflare Pages + D1 零成本部署指南](docs/cloudflare-deploy-guide.md)。
