# Cloudflare Pages + D1 零成本部署与日常使用指南（方式 A）

本指南面向 **全网页操作（无需在本机安装 Wrangler CLI）** 的 Cloudflare Pages + D1 部署流程。按照以下步骤顺序操作，约 5 到 10 分钟即可将你的个人数字花园正式上线到 Cloudflare 全球边缘网络，并启用免费的 D1 实时阅读量、点赞与联系表单功能。

---

## 零、已完成交付的内容概览

以下工程代码均已完成构建校验并推送至你的 GitHub 仓库：

- GitHub 仓库地址：`https://github.com/STY798/digital-garden-demo01`
- 核心架构：Astro 7 静态优先站点 + React 19 按需交互群岛 + Cloudflare Pages Functions + Cloudflare D1 SQLite
- 已内置的全部页面与能力：
  - 全部核心页面：首页（`/`）、文章列表与标签筛选（`/blog/`）、文章详情与目录 TOC（`/blog/【文章ID】/`）、项目展示（`/projects/`）、关于（`/about/`）、近况（`/now/`）、装备（`/uses/`）、联系（`/contact/`）、自定义 404 页面（`/404`）。
  - 边缘动态接口：`functions/api/stats.ts`（阅读量与点赞原子统计）与 `functions/api/contact.ts`（含隐藏蜜罐防垃圾校验的留言入库）。
  - 数据库建表脚本：`db/schema.sql`（可幂等重复执行）。
  - 自动 OG 社交预览图：构建期使用 Satori + Resvg 自动生成 1200×630 高清 PNG（如 `/og/home.png` 与每篇文章的 `/og/blog/【文章ID】.png`）。
  - SEO 与 AI 检索友好端点：`/robots.txt`、`/sitemap-index.xml`、`/rss.xml`、`/llms.txt`。

**费用说明：** 整个架构完全运行在 Cloudflare 免费套餐内（Pages 静态资源不限流量，Functions 每日 10 万次请求，D1 免费存储与每日数百万次读取），无需购买或续费 VPS 服务器。

---

## 第一步：在 Cloudflare Dashboard 创建 D1 数据库

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)（如尚无账号，使用邮箱免费注册即可，无需绑定信用卡）。
2. 在左侧导航栏中，展开 **Storage & Databases**，点击 **D1 SQL Database**。
3. 点击右上角的 **Create**（或 **Create database**）按钮。
4. 在 **Database name** 输入框中填写：`garden-db`。
5. 位置（Location）保持默认的 **Automatic** 即可，点击 **Create** 完成创建。

**提示：** 数据库名称请严格使用 `garden-db`，与仓库内 `wrangler.toml` 和后续绑定步骤保持一致。

---

## 第二步：初始化数据表（执行 `db/schema.sql`）

1. 在刚创建好的 `garden-db` 数据库详情页中，切换到顶部的 **Console** 标签页。
2. 将下方与仓库 `db/schema.sql` 完全一致的 SQL 语句全部复制，粘贴到 SQL 输入框中：

```sql
CREATE TABLE IF NOT EXISTS page_stats (
  slug TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON contact_messages (created_at DESC);
```

3. 点击 **Execute** 运行脚本，看到执行成功提示即可。
4. 可选快速确认：在 Console 中运行下方查询，确认返回结果包含 `page_stats` 和 `contact_messages` 两张表：

```sql
SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;
```

---

## 第三步：在 Cloudflare Pages 导入 GitHub 仓库并完成首次构建

1. 返回 Cloudflare Dashboard 左侧导航栏，点击 **Workers & Pages**（部分新版界面路径为 **Compute (Workers) -> Workers & Pages**）。
2. 点击 **Create** 按钮，选择顶部的 **Pages** 选项卡，然后点击 **Import an existing Git repository**（连接 Git 仓库）。
3. 首次使用需要点击 **Connect GitHub** 授权 Cloudflare 访问你的 GitHub 账号 `STY798`（可仅授权 `digital-garden-demo01` 单个仓库）。
4. 在仓库列表中选择 `STY798/digital-garden-demo01`，点击 **Begin setup**。
5. 按下表填写构建配置（每一项都请仔细核对）：

| 配置项 | 填写值 | 说明 |
| --- | --- | --- |
| Project name | `digital-garden-demo01` | 将生成默认免费域名 `https://digital-garden-demo01.pages.dev` |
| Production branch | `main` | 监听主分支推送自动部署 |
| Framework preset | `Astro`（或 `None`） | 选 `Astro` 后请确认下方命令与输出目录准确无误 |
| Build command | `pnpm run build` | 执行 Astro 静态构建与 OG 图片生成 |
| Build output directory | `dist` | Astro 生产构建输出目录 |

6. 展开页面下方的 **Environment variables (advanced)**，新增一条环境变量：
   - Variable name：`NODE_VERSION`
   - Value：`22`
7. 点击 **Save and Deploy** 开始首次自动构建与部署，通常 1 至 2 分钟即可完成。

**提示：** 首次构建完成时，由于尚未在 Pages 中绑定 D1 数据库，网站页面和样式已经可以正常访问，此时接口会自动处于安全的 `fallback` 演示模式；完成第四步绑定后即可切换为真实 D1 持久化模式。

---

## 第四步：绑定 D1 数据库（`DB` -> `garden-db`）并重新部署

1. 进入刚才部署好的 Pages 项目 `digital-garden-demo01`。
2. 点击顶部菜单的 **Settings**，在左侧子菜单中找到 **Bindings**（旧版界面称为 **Functions -> D1 database bindings**）。
3. 点击 **Add**，选择 **D1 database**：
   - Variable name：`DB`（必须全大写 `DB`，与代码中 `env.DB` 一致）
   - D1 database：在下拉菜单中选择 `garden-db`
   - 应用环境：先为 **Production** 添加；建议同时为 **Preview** 也添加同一绑定，方便后续预览分支测试。
4. 点击 **Save** 保存绑定配置。
5. 切换到顶部菜单的 **Deployments**，找到最新一条 Production 部署记录，点击右侧的 **...** 菜单，选择 **Retry deployment**。

**为什么需要 Retry deployment？** Cloudflare Pages 的绑定变更不会自动热注入已发布的历史快照，触发一次重新部署后，边缘函数 `/api/stats` 与 `/api/contact` 才会正式读取到 `env.DB`。

**关于 `wrangler.toml` 的说明：** 仓库里的 `wrangler.toml` 默认注释掉了 `pages_build_output_dir = "dist"`，这样 Cloudflare Pages 不会把文件里的占位 `database_id` 当作生产配置，也不会将控制台中的 **Settings -> Bindings** 锁定为只读，从而确保方式 A 网页端绑定顺畅生效。如果未来需要在本地使用 Wrangler CLI 联调（例如执行 `npx wrangler pages dev dist`）或改由 `wrangler.toml` 托管生产绑定，再将 `garden-db` 概览页的真实 Database ID 填入并按需取消 `pages_build_output_dir = "dist"` 的注释即可。

---

## 第五步：域名选择与站点 URL 同步

你有两个灵活选择：

### 方案 1：直接使用 Cloudflare 永久免费的 `*.pages.dev` 域名（零花费）

部署完成后，你的站点默认即可通过 `https://digital-garden-demo01.pages.dev` 访问，自动配备 HTTPS 证书。仓库中默认配置的域名正是这个地址，无需做任何改动即可直接对外分享。

如果创建项目时 Cloudflare 自动分配了略有差异的二级域名（例如 `digital-garden-demo01-abc.pages.dev`），只需按下方「同步域名配置」步骤更新为实际地址即可。

### 方案 2：绑定自定义独立域名（可选）

如果你已有个人域名（例如 `yourname.dev` 或 `blog.yourname.com`）：

1. 在 Pages 项目中切换到 **Custom domains** 标签页，点击 **Set up a custom domain**。
2. 输入你的域名并点击 **Continue**。
3. 若域名 DNS 托管在 Cloudflare，点击 **Activate domain** 会自动添加 CNAME 记录并签发免费 SSL 证书；若域名托管在其他服务商，按页面提示添加对应的 CNAME 记录即可，几分钟后生效。

### 同步域名配置（更换域名后执行）

为确保 SEO 规范链接（`canonical`）、社交分享卡片（`og:image`）、`/robots.txt`、`/sitemap-index.xml`、`/rss.xml` 和 `/llms.txt` 中的绝对链接全部指向你的最终域名，请修改以下两处文件并推送到 `main` 分支：

1. `astro.config.mjs` 中的 `site` 字段：

```js
site: 'https://【你的最终域名】',
```

2. `src/config/site.ts` 中的 `SITE.url` 字段：

```ts
url: 'https://【你的最终域名】',
```

提交推送后，Cloudflare Pages 会在约 1 分钟内自动重新构建生效。

---

## 第六步：上线验收检查清单

重新部署完成后，请将下方地址中的 `【你的最终域名】` 替换为实际域名（默认即 `digital-garden-demo01.pages.dev`），逐项在浏览器中打开验收：

| 检查项 | 验证地址 / 操作方式 | 预期结果 |
| --- | --- | --- |
| 核心页面正常访问 | 依次访问 `/`、`/blog/`、`/projects/`、`/about/`、`/now/`、`/uses/`、`/contact/` | 全部返回 HTTP 200，排版清晰，右上角深浅主题切换流畅无闪烁 |
| 自定义 404 页面 | 访问 `/this-page-does-not-exist` | 显示带有返回链接的中文 404 提示页，而非浏览器默认错误页 |
| D1 统计接口生效 | 浏览器直接打开 `https://【你的最终域名】/api/stats?slug=site:total` | 返回 JSON 且包含 `"mode":"d1"`（而非 `"fallback"`） |
| 文章阅读与点赞持久化 | 打开任意文章页，点击「觉得不错」点赞并刷新页面 | 提示已连接 D1 实时同步，刷新后阅读量与点赞数保留且递增 |
| 联系表单入库 D1 | 打开 `/contact/`，填写姓名、邮箱和留言提交 | 页面提示「留言已安全送达边缘数据库」，接口返回 `"mode":"d1"` |
| D1 后台查看真实留言 | 在 Cloudflare D1 `garden-db` 的 Console 执行 `SELECT * FROM contact_messages ORDER BY id DESC LIMIT 10;` | 可看到刚刚提交的测试留言记录 |
| 自动 OG 社交卡片 | 打开 `/og/home.png` 与 `/og/blog/zero-cost-edge-architecture.png` | 浏览器直接展示 1200×630 高清黑曜石翡翠风 PNG 图片，无乱码缺字 |
| SEO Robots 文件 | 打开 `/robots.txt` | 显示 `Allow: /` 以及完整的 `Sitemap: https://.../sitemap-index.xml` |
| GEO AI 目录文件 | 打开 `/llms.txt` | 返回结构清晰的纯文本 Markdown 站点索引，列出核心页面、项目与全部文章 |
| RSS 订阅与站点地图 | 打开 `/rss.xml` 与 `/sitemap-index.xml` | 均返回格式合法的 XML 文档且包含全部已发布文章 |

---

## 第七步：个性化修改资料与日常三步发文

### 1. 修改占位个人资料（仅需编辑 1 个文件）

当前站点默认内置了「林屿（Lin Yu）」作为示例占位内容。你可以在 GitHub 网页端直接在线编辑，或在本地拉取仓库后修改 `src/config/site.ts`：

- `SITE.name`：你的网站名称（例如 `张明的数字花园`）
- `SITE.author` / `SITE.authorEn`：你的中文名与英文名（英文名用于 OG 社交卡片页脚）
- `SITE.handle`：你的个人代号（例如 `@zhangming`）
- `SITE.avatarInitials`：2 个大写英文字母缩写（同步显示在导航栏与 OG 卡片左上角徽标）
- `SITE.role` / `SITE.tagline` / `SITE.description`：个人定位、标语与 SEO 简介
- `SITE.email` / `SITE.location` / `SITE.socials`：联系邮箱、所在城市与社交链接
- `SITE.ogDefaultTitle` / `SITE.ogDefaultSubtitle`：请保持英文，确保构建期 Satori 渲染 1200×630 PNG 字体完整
- `PROJECTS` / `ABOUT_DATA` / `NOW_DATA` / `USES_DATA`：按模板结构替换为你的项目、经历、近况与工具清单

修改完成后提交并推送至 `main` 分支，Cloudflare Pages 即会自动更新全站。

### 2. 日常三步发布新文章

以后每次写新文章，完全不需要碰配置或数据库，只需三步：

1. **新建文件**：在 `src/content/blog/` 目录下创建一个英文短横线命名的 `.mdx` 文件，例如 `src/content/blog/my-first-real-post.mdx`（文件名即文章 URL 路径 `/blog/my-first-real-post/`）。
2. **粘贴模板并写作**：

```markdown
---
title: "这里填你的中文文章标题"
ogTitle: "English Title for Social Preview Card"
description: "一两句话概括文章核心内容，会展示在文章列表、搜索摘要和 RSS 中。"
pubDate: 2026-12-28
tags:
  - 工程笔记
  - Astro
draft: false
featured: false
---

在这里开始用 Markdown 写正文。

## 小节标题

使用 `##` 和 `###` 标题时，文章详情页会自动生成右侧/顶部目录（TOC）。
```

**字段小贴士：**
- `ogTitle` 请填写英文标题，用于构建期自动生成 1200×630 社交分享图片（避免缺字）。
- 如果文章还没写完，先把 `draft: true` 设为草稿状态，构建时会自动隐藏，不会出现在线上列表、RSS 或 `llms.txt` 中。
- `featured: true` 标记的文章可优先用于精选展示。

3. **推送发布**：

```bash
git add src/content/blog/my-first-real-post.mdx
git commit -m "post: add my first real post"
git push
```

也可以直接在 GitHub 网页版进入 `src/content/blog/` 目录点击 **Add file -> Create new file** 在线写完提交，同样会自动触发 Cloudflare Pages 构建与全球发布。

---

## 常见问题排查

- **问：为什么 `/api/stats` 返回的依然是 `"mode": "fallback"`？**
  答：请依次确认两点：第一，Pages 项目的 `Settings -> Bindings` 中已添加 D1 绑定且变量名严格为大写 `DB`；第二，保存绑定后已经在 `Deployments` 页面点击了 **Retry deployment**。如果 D1 已经绑定但尚未执行建表 SQL，返回 JSON 中会附带 `detail` 提示，请回到第二步在 D1 Console 执行 `db/schema.sql`。
- **问：部署时报错提示找不到 `pnpm` 或 Node 版本过低怎么办？**
  答：请进入 Pages 项目的 `Settings -> Variables and Secrets`，确认已添加环境变量 `NODE_VERSION=22`，然后重新部署。
- **问：如何查看别人通过联系表单发送给我的留言？**
  答：打开 Cloudflare Dashboard -> **Storage & Databases** -> **D1 SQL Database** -> `garden-db` -> **Console**，运行下方 SQL 即可按最新时间倒序查看全部留言：

```sql
SELECT id, name, email, message, created_at
FROM contact_messages
ORDER BY created_at DESC
LIMIT 50;
```
