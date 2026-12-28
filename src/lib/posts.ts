import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;

/**
 * 获取所有已发布文章（自动过滤 draft: true），按发布时间倒序排列。
 */
export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/**
 * 根据中英文混合正文估算阅读时长（分钟，最少 1 分钟）。
 * 按中文约 350 字/分钟、英文约 220 词/分钟折算，自动忽略常见 Markdown 标记符号。
 */
export function getReadingTime(body: string | undefined): number {
  if (!body) return 1;

  const cleaned = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>|#-]/g, ' ');

  const cjkMatches = cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? [];
  const latinMatches = cleaned
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ')
    .match(/[A-Za-z0-9]+/g) ?? [];

  const minutes = cjkMatches.length / 350 + latinMatches.length / 220;
  return Math.max(1, Math.ceil(minutes));
}

/**
 * 统计所有文章的标签频次，按文章数降序、中文拼音升序排列。
 */
export function getAllTags(posts: BlogPost[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();

  for (const post of posts) {
    for (const tag of post.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN'));
}

/**
 * 将 Date 稳定格式化为 YYYY-MM-DD（使用 UTC 日期部分，避免 YAML 日期在不同时区偏移一天）。
 */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
