/**
 * 站点全局配置中心（Personal Digital Garden Config）
 *
 * 个性化指南：
 * 1. 修改下方 SITE 中的昵称、简介、邮箱与社交链接，即可同步更新全站标题、SEO Meta、页脚与联系页。
 * 2. 如绑定了自定义域名，请同时更新 SITE.url 与项目根目录 astro.config.mjs 中的 site 字段。
 * 3. ogDefaultTitle / ogDefaultSubtitle 建议保留英文，以确保构建期 Satori 渲染 1200×630 PNG 字体完整无缺字。
 * 4. PROJECTS / ABOUT_DATA / NOW_DATA / USES_DATA 分别驱动项目、关于、近况与装备页面，按需增删即可。
 */

export interface SocialLink {
  label: string;
  href: string;
  handle: string;
}

export interface SiteConfig {
  name: string;
  handle: string;
  author: string;
  authorEn: string;
  role: string;
  tagline: string;
  description: string;
  url: string;
  locale: string;
  email: string;
  location: string;
  avatarInitials: string;
  ogDefaultTitle: string;
  ogDefaultSubtitle: string;
  socials: SocialLink[];
}

export interface NavItem {
  label: string;
  href: string;
}

export interface ArchitecturePillar {
  index: string;
  title: string;
  subtitle: string;
  description: string;
  metric: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  status: 'Active' | 'Shipped' | 'Lab';
  year: string;
  stack: string[];
  href: string;
  repo?: string;
  featured?: boolean;
}

export interface AboutData {
  intro: string[];
  principles: { title: string; body: string }[];
  timeline: { period: string; role: string; summary: string }[];
  stack: { category: string; items: string[] }[];
}

export interface NowData {
  updatedAt: string;
  location: string;
  focus: { title: string; detail: string }[];
  reading: { title: string; author: string; note: string }[];
  exploring: string[];
}

export interface UsesData {
  intro: string;
  groups: { title: string; items: { name: string; detail: string }[] }[];
}

// 站点基础身份信息（将占位信息替换为你的个人资料即可）
export const SITE: SiteConfig = {
  name: '林屿的数字花园',
  handle: '@linyu.dev',
  author: '林屿',
  authorEn: 'Lin Yu',
  role: '全栈架构师 · 边缘 Web 实践者',
  tagline: '以 95% 静态内容与 5% 边缘算力，构筑零运维成本、长期演进的个人数字花园。',
  description:
    '林屿（Lin Yu）的个人数字花园与工程手记，记录 Astro 静态优先架构、Cloudflare Pages + D1 边缘实践、前端性能工程与长期写作思考。',
  url: 'https://digital-garden-demo01.pages.dev',
  locale: 'zh-CN',
  email: 'hello@example.com',
  location: '上海 · Remote',
  avatarInitials: 'LY',
  ogDefaultTitle: 'Lin Yu — Personal Digital Garden',
  ogDefaultSubtitle:
    'Zero-cost Astro 7 + Cloudflare Pages & D1 engineering essays, projects, and evergreen notes.',
  socials: [
    {
      label: 'GitHub',
      href: 'https://github.com/STY798/digital-garden-demo01',
      handle: 'github.com/STY798',
    },
    {
      label: 'Email',
      href: 'mailto:hello@example.com',
      handle: 'hello@example.com',
    },
    {
      label: 'RSS',
      href: '/rss.xml',
      handle: '/rss.xml',
    },
    {
      label: 'LLMs',
      href: '/llms.txt',
      handle: '/llms.txt',
    },
  ],
};

// 顶部主导航项（与 src/pages 下的路由保持一致）
export const NAV_ITEMS: NavItem[] = [
  { label: '首页', href: '/' },
  { label: '文章', href: '/blog/' },
  { label: '项目', href: '/projects/' },
  { label: '关于', href: '/about/' },
  { label: '近况', href: '/now/' },
  { label: '装备', href: '/uses/' },
  { label: '联系', href: '/contact/' },
];

// 首页四大架构支柱卡片（阐述零成本个人站点的核心工程取舍）
export const ARCHITECTURE_PILLARS: ArchitecturePillar[] = [
  {
    index: '01',
    title: 'Astro 7 静态优先与 Islands 群岛',
    subtitle: 'Static-First · Zero JS by Default',
    description:
      '首页、文章列表与正文页面默认不向浏览器发送任何前端框架运行时；仅在文章点赞统计与联系表单处按需水合 React 19 交互群岛。',
    metric: '0 KB 首页框架 JS',
  },
  {
    index: '02',
    title: 'Cloudflare Pages + D1 边缘数据库',
    subtitle: 'Edge SQLite · Atomic Upsert',
    description:
      '静态资源分发至全球边缘节点，动态接口运行在同域 Pages Functions，通过原子 SQL 写入 Cloudflare D1，实现实时浏览量、点赞与蜜罐防垃圾留言。',
    metric: '300+ 全球边缘节点',
  },
  {
    index: '03',
    title: '构建期自动 OG 图 + GEO 友好',
    subtitle: 'Build-Time Satori PNG · llms.txt',
    description:
      '构建时由 Satori 与 Resvg 自动为每个路由与每篇文章生成 1200×630 高清社交卡片，并同步输出 JSON-LD、Sitemap、RSS 与面向 AI 检索的 /llms.txt。',
    metric: '1200×630 自动生成',
  },
  {
    index: '04',
    title: '零运维与永久免费额度架构',
    subtitle: 'Zero Server Ops · Git Push Deploy',
    description:
      '无需购买或维护 VPS，没有续费焦虑与安全补丁负担。一次 git push 自动触发构建发布，全站轻松运行在 Cloudflare 免费套餐内。',
    metric: '¥0 / 月 运行成本',
  },
];

// 精选项目展示数据（首页默认展示 featured: true 的前 3 项，项目页展示全部）
export const PROJECTS: ProjectItem[] = [
  {
    id: 'digital-garden-demo01',
    name: 'Garden Zero',
    tagline: 'Astro 7 + Cloudflare D1 零成本数字花园工程模板',
    description:
      '一套开箱即用的个人出版与知识沉淀架构：静态优先渲染、双主题编辑排版系统、构建期 Satori OG 图、边缘点赞与蜜罐联系表单。',
    status: 'Active',
    year: '2026',
    stack: ['Astro 7', 'React 19', 'Cloudflare D1', 'MDX'],
    href: '/',
    repo: 'https://github.com/STY798/digital-garden-demo01',
    featured: true,
  },
  {
    id: 'edge-og-studio',
    name: 'Satori Card Kit',
    tagline: '免无头浏览器的构建期 Open Graph 卡片流水线',
    description:
      '抛弃沉重的 Puppeteer 截图方案，直接使用 Satori 排版引擎 + Resvg Rust 渲染器，在 CI 构建阶段 200ms 内批量输出高清社交预览图。',
    status: 'Shipped',
    year: '2026',
    stack: ['Satori', 'Resvg', 'TypeScript', 'Fontsource'],
    href: '/og/home.png',
    repo: 'https://github.com/STY798/digital-garden-demo01',
    featured: true,
  },
  {
    id: 'd1-pulse',
    name: 'D1 Pulse',
    tagline: '无 Cookie、隐私优先的边缘阅读与互动统计微引擎',
    description:
      '不追踪用户指纹，不加载第三方统计脚本；仅通过 40 行 Cloudflare Pages Functions 与 SQLite 原子递增，记录真实阅读与认可反馈。',
    status: 'Active',
    year: '2025',
    stack: ['Cloudflare Functions', 'D1 SQLite', 'Web Fetch'],
    href: '/blog/zero-cost-edge-architecture/',
    featured: true,
  },
  {
    id: 'cjk-mdx-lint',
    name: 'CJK Prose Lint',
    tagline: '面向中文技术写作的 MDX 排版与可读性静态检查实验',
    description:
      '在提交文章前自动校验中英文标点规范、Frontmatter 字段完整性、标题层级跳转与代码块语言标注，保持长期写作的一致质感。',
    status: 'Lab',
    year: '2025',
    stack: ['Unified', 'Remark', 'Node.js 22', 'CLI'],
    href: '/blog/why-i-keep-a-digital-garden/',
    featured: false,
  },
];

// 「关于」页面数据
export const ABOUT_DATA: AboutData = {
  intro: [
    '你好，我是林屿（Lin Yu），一名长期关注 Web 性能、内容架构与边缘计算的独立全栈工程师。过去几年里，我参与过面向开发者的设计系统、文档引擎与边缘 API 平台建设。',
    '这座网站是我的个人数字花园（Digital Garden）：它既不是追求日更的资讯流，也不是一成不变的静态简历，而是一处按主题持续修订、生长与连接的公开工作台。',
    '我相信优秀的个人软件应当克制、透明且经得起时间检验——用最简单的静态 HTML 承载内容，用恰到好处的边缘算力承接交互，把注意力留给真正值得长期打磨的想法与作品。',
  ],
  principles: [
    {
      title: '默认零复杂度（Zero Complexity by Default）',
      body: '先问静态 HTML 与语义化 CSS 能否解决 90% 的问题，只有在确有必要时才引入客户端状态与数据库。',
    },
    {
      title: '把性能当作排版的一部分',
      body: '首屏渲染速度、无闪烁的主题切换与稳定的布局位移，和字距行高一样直接决定阅读者的信任感。',
    },
    {
      title: '公开迭代，长期修剪',
      body: '文章发布不是终点而是起点。随着新实践出现，持续回访、修正并补充旧笔记，让知识复利而非过期。',
    },
    {
      title: '数据主权与隐私尊重',
      body: '内容以纯文本 MDX 保存在自己的 Git 仓库中；站内统计不植入广告追踪器，不向第三方出售访问轨迹。',
    },
  ],
  timeline: [
    {
      period: '2025 — 至今',
      role: '独立产品与边缘 Web 架构师',
      summary: '专注 Astro、Cloudflare Workers/D1 与开发者内容工作流，打造轻量级个人软件与出版工具。',
    },
    {
      period: '2022 — 2025',
      role: '高级前端与设计系统工程师',
      summary: '主导多品牌组件库、文档站点与核心 Web 指标治理，将主站 LCP 压缩至 1.1 秒以内。',
    },
    {
      period: '2020 — 2022',
      role: '全栈开发工程师',
      summary: '负责 TypeScript 后端服务、内容管理系统与 CI/CD 自动化发布链路建设。',
    },
    {
      period: '2018 — 2020',
      role: 'Web 开发起步与开源贡献',
      summary: '从静态站点生成器与开源文档翻译起步，开始系统记录工程笔记并养成长期写作习惯。',
    },
  ],
  stack: [
    {
      category: '内容与前端层',
      items: ['Astro 7', 'TypeScript 5', 'React 19 Islands', 'MDX', '现代原生 CSS'],
    },
    {
      category: '边缘与数据层',
      items: ['Cloudflare Pages', 'Pages Functions', 'Cloudflare D1', 'SQLite', 'REST / Web Standards'],
    },
    {
      category: 'SEO / GEO 与构建',
      items: ['Satori + Resvg', 'JSON-LD', 'RSS / Sitemap', 'llms.txt', 'Shiki 双主题高亮'],
    },
    {
      category: '日常工程工具',
      items: ['Git & GitHub', 'pnpm', 'Wrangler CLI', 'Node.js 22', 'Lighthouse'],
    },
  ],
};

// 「近况 / Now」页面数据（受 nownownow.com 启发，建议每 1-2 个月顺手更新一次）
export const NOW_DATA: NowData = {
  updatedAt: '2026-12-28',
  location: '上海 · 远程工作',
  focus: [
    {
      title: '打磨零成本数字花园架构',
      detail: '完善 Astro 7 Content Layer、构建期 Satori 社交卡片与 Cloudflare D1 边缘统计的协同细节，整理成可复用的中文部署文档。',
    },
    {
      title: '实践面向 AI 时代的内容结构化（GEO）',
      detail: '探索如何通过清晰的语义层次、JSON-LD 与 /llms.txt，让个人长文同时对人类读者和 AI 检索代理保持高信噪比。',
    },
    {
      title: '建立每周一篇的深度工程写作节奏',
      detail: '减少碎片化刷屏，把日常踩坑、性能基准测试与架构取舍沉淀为可检索、可引用的常青笔记。',
    },
  ],
  reading: [
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      note: '常读常新的系统设计圣经，最近在重读复制与一致性章节，用来对照边缘 SQLite 的边界场景。',
    },
    {
      title: 'The Elements of Typographic Style',
      author: 'Robert Bringhurst',
      note: '重新校准网页排版的节奏感：行宽、行高与留白比例比任何炫技动效都更耐久。',
    },
    {
      title: 'A Philosophy of Software Design',
      author: 'John Ousterhout',
      note: '反复提醒自己警惕浅模块和过度抽象，保持每个文件边界清晰、一眼看懂。',
    },
  ],
  exploring: [
    'Astro 7 Content Layer 自定义数据加载器',
    'Cloudflare D1 边缘读写延迟与批量事务模式',
    '无框架 CSS 变量驱动的微交互与可访问性细节',
    '面向中文阅读体验的现代字体子集与加载策略',
    '本地优先（Local-first）个人笔记同步方案',
  ],
};

// 「装备 / Uses」页面数据（受 uses.tech 启发）
export const USES_DATA: UsesData = {
  intro:
    '这里记录我日常编码、写作与思考时真正依赖的软硬件清单。原则只有一条：顺手、稳定、少折腾，把精力留在产出本身。',
  groups: [
    {
      title: '硬件与桌面',
      items: [
        { name: 'MacBook Pro 14" (Apple Silicon)', detail: '主力开发与写作机器，静音、长续航，随时可以在书房或咖啡馆进入心流。' },
        { name: '27" 4K HiDPI 外接显示器', detail: '开启原生缩放模式，配合深色编辑界面长时间阅读代码和中文长文不累眼。' },
        { name: '低噪矮轴机械键盘', detail: '75% 紧凑配列，保留独立方向键与功能区，手感干脆适合高频写作。' },
        { name: '降噪头戴式耳机', detail: '深度调试和起草文章时用来隔离环境噪声，通常搭配无歌词环境音。' },
      ],
    },
    {
      title: '编辑器、终端与字体',
      items: [
        { name: 'VS Code / 现代 AI 辅助编辑器', detail: '搭配严格 TypeScript 校验与精简插件集，启动快、干扰少。' },
        { name: 'Ghostty + Zsh + Starship', detail: '极简终端提示符，一眼看清 Git 分支、Node 版本与命令耗时。' },
        { name: 'JetBrains Mono + Plus Jakarta Sans', detail: '等宽代码字体清晰分辨 0/O/1/l，正文西文与中文系统黑体自然衔接。' },
      ],
    },
    {
      title: '建站与托管技术栈',
      items: [
        { name: 'Astro 7 + MDX', detail: '静态优先内容框架，将文章以纯文本版本化管理，兼具 Markdown 简洁度与组件扩展力。' },
        { name: 'Cloudflare Pages + D1', detail: '全球 CDN、边缘无服务器函数与 SQLite 数据库一站托管，个人站点免费额度充裕。' },
        { name: 'GitHub + pnpm', detail: '单一主分支推送即发布，依赖安装轻量且锁定精准。' },
      ],
    },
    {
      title: '写作与知识沉淀',
      items: [
        { name: 'Obsidian（本地 Markdown 库）', detail: '先在本地自由起草、建立双链卡片，打磨成熟后再移入数字花园公开发布。' },
        { name: 'Excalidraw', detail: '快速勾勒架构图与数据流草图，清晰直观不过度修饰。' },
        { name: 'RSS 阅读器 + 精选订阅源', detail: '主动挑选高质量独立博客与工程团队更新，取代算法推荐信息流。' },
      ],
    },
  ],
};
