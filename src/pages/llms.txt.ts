import type { APIRoute } from 'astro';
import { PROJECTS, SITE } from '../config/site';
import { formatDate, getPublishedPosts } from '../lib/posts';

export const prerender = true;

function toAbsoluteUrl(href: string, baseUrl: URL): string {
  if (/^(https?:|mailto:)/i.test(href)) {
    return href;
  }
  return new URL(href, baseUrl).href;
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = site ?? new URL(SITE.url);
  const posts = await getPublishedPosts();
  const featuredProjects = PROJECTS.filter((project) => project.featured);
  const projectList = featuredProjects.length > 0 ? featuredProjects : PROJECTS;

  const keyPages: Array<{ title: string; path: string; note: string }> = [
    { title: '首页 / Home', path: '/', note: '站点概览、四大零成本架构支柱、精选项目与最新文章。' },
    { title: '文章 / Blog', path: '/blog/', note: '全部技术文章与按标签筛选的数字花园笔记索引。' },
    { title: '项目 / Projects', path: '/projects/', note: '代表性开源项目、工具实验与技术栈展示。' },
    { title: '关于 / About', path: '/about/', note: '个人介绍、工程信条、履历时间线与技术栈矩阵。' },
    { title: '近况 / Now', path: '/now/', note: '当前工作重心、阅读清单与正在探索的方向。' },
    { title: '装备 / Uses', path: '/uses/', note: '日常软硬件工具、编辑器与云服务清单。' },
    { title: '联系 / Contact', path: '/contact/', note: '基于 Cloudflare Pages Functions + D1 的隐私优先联系表单与社交渠道。' },
  ];

  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `- Author: ${SITE.author} (${SITE.authorEn})`,
    `- Role: ${SITE.role}`,
    `- Handle: ${SITE.handle}`,
    `- Tagline: ${SITE.tagline}`,
    `- Canonical URL: ${baseUrl.href}`,
    `- RSS Feed: ${new URL('/rss.xml', baseUrl).href}`,
    `- Sitemap: ${new URL('/sitemap-index.xml', baseUrl).href}`,
    '',
    '## Key Pages',
    '',
    ...keyPages.map(
      (page) =>
        `- [${page.title}](${new URL(page.path, baseUrl).href}): ${page.note}`,
    ),
    '',
    '## Featured Projects',
    '',
    ...projectList.map((project) => {
      const targetUrl = toAbsoluteUrl(project.href, baseUrl);
      const repoSuffix = project.repo ? ` | Repo: ${project.repo}` : '';
      return `- [${project.name}](${targetUrl}) (${project.status}, ${project.year}): ${project.tagline} — ${project.description} [Stack: ${project.stack.join(', ')}]${repoSuffix}`;
    }),
    '',
    '## Articles',
    '',
    ...posts.map((post) => {
      const postUrl = new URL(`/blog/${post.id}/`, baseUrl).href;
      const dateStr = formatDate(post.data.pubDate);
      const tagStr =
        post.data.tags.length > 0 ? ` | Tags: ${post.data.tags.join(', ')}` : '';
      return `- [${post.data.title}](${postUrl}) (${dateStr}${tagStr}): ${post.data.description}`;
    }),
    '',
    '## Profiles & Feeds',
    '',
    ...SITE.socials.map(
      (social) =>
        `- ${social.label}: ${toAbsoluteUrl(social.href, baseUrl)} (${social.handle})`,
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
