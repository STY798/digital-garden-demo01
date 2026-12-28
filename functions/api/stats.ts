export interface Env {
  DB?: D1Database;
}

interface PageStatsRow {
  slug: string;
  views: number;
  likes: number;
}

interface StatsResponse {
  slug: string;
  views: number;
  likes: number;
  siteViews: number;
  mode: 'd1' | 'fallback';
  detail?: string;
}

const SITE_TOTAL_SLUG = 'site:total';
const SLUG_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9/_:-]{0,119}$/;

const FALLBACK_PAGE_VIEWS = 128;
const FALLBACK_PAGE_LIKES = 18;
const FALLBACK_SITE_VIEWS = 1024;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function normalizeSlug(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '');
  if (!trimmed || trimmed.length > 120) return null;
  if (trimmed.includes('..') || trimmed.includes('//')) return null;
  if (!SLUG_PATTERN.test(trimmed)) return null;
  return trimmed;
}

function buildFallbackStats(
  slug: string,
  action?: 'view' | 'like',
  detail?: string,
): StatsResponse {
  const isSiteTotal = slug === SITE_TOTAL_SLUG;
  let views = isSiteTotal ? FALLBACK_SITE_VIEWS : FALLBACK_PAGE_VIEWS;
  let likes = FALLBACK_PAGE_LIKES;
  let siteViews = FALLBACK_SITE_VIEWS;

  if (action === 'view') {
    views += 1;
    siteViews += 1;
  } else if (action === 'like') {
    likes += 1;
  }

  return {
    slug,
    views,
    likes,
    siteViews,
    mode: 'fallback',
    ...(detail ? { detail } : {}),
  };
}

function isMissingTableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /no such table/i.test(message);
}

async function readStatsFromD1(db: D1Database, slug: string): Promise<StatsResponse> {
  const query =
    slug === SITE_TOTAL_SLUG
      ? db
          .prepare('SELECT slug, views, likes FROM page_stats WHERE slug = ?')
          .bind(SITE_TOTAL_SLUG)
      : db
          .prepare('SELECT slug, views, likes FROM page_stats WHERE slug IN (?, ?)')
          .bind(slug, SITE_TOTAL_SLUG);

  const result = await query.all<PageStatsRow>();
  const rows = result.results ?? [];
  const slugRow = rows.find((row) => row.slug === slug);
  const siteRow = rows.find((row) => row.slug === SITE_TOTAL_SLUG);

  return {
    slug,
    views: Number(slugRow?.views ?? 0),
    likes: Number(slugRow?.likes ?? 0),
    siteViews: Number(siteRow?.views ?? 0),
    mode: 'd1',
  };
}

export const onRequestOptions: PagesFunction<Env> = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      'Access-Control-Max-Age': '86400',
    },
  });
};

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const rawSlug = url.searchParams.get('slug') ?? SITE_TOTAL_SLUG;
  const slug = normalizeSlug(rawSlug);

  if (!slug) {
    return jsonResponse({ error: '无效的 slug 参数。' }, 400);
  }

  if (!env.DB) {
    return jsonResponse(buildFallbackStats(slug), 200);
  }

  try {
    const stats = await readStatsFromD1(env.DB, slug);
    return jsonResponse(stats, 200);
  } catch (error) {
    if (isMissingTableError(error)) {
      return jsonResponse(
        buildFallbackStats(
          slug,
          undefined,
          'D1 数据表尚未初始化，请先在 Cloudflare D1 Console 执行 db/schema.sql。',
        ),
        200,
      );
    }

    console.error('[api/stats GET] D1 error:', error);
    return jsonResponse({ error: '读取统计数据失败，请稍后重试。' }, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: '请求体必须是合法的 JSON。' }, 400);
  }

  if (!payload || typeof payload !== 'object') {
    return jsonResponse({ error: '请求参数格式不正确。' }, 400);
  }

  const record = payload as Record<string, unknown>;
  const slug = normalizeSlug(record.slug);
  const action = record.action;

  if (!slug) {
    return jsonResponse({ error: '无效的 slug 参数。' }, 400);
  }

  if (action !== 'view' && action !== 'like') {
    return jsonResponse({ error: 'action 必须为 "view" 或 "like"。' }, 400);
  }

  if (!env.DB) {
    return jsonResponse(buildFallbackStats(slug, action), 200);
  }

  try {
    if (action === 'view') {
      const upsertViewSql = `
        INSERT INTO page_stats (slug, views, likes, updated_at)
        VALUES (?, 1, 0, datetime('now'))
        ON CONFLICT(slug) DO UPDATE SET
          views = views + 1,
          updated_at = datetime('now')
      `;

      if (slug === SITE_TOTAL_SLUG) {
        await env.DB.prepare(upsertViewSql).bind(SITE_TOTAL_SLUG).run();
      } else {
        await env.DB.batch([
          env.DB.prepare(upsertViewSql).bind(slug),
          env.DB.prepare(upsertViewSql).bind(SITE_TOTAL_SLUG),
        ]);
      }
    } else {
      const upsertLikeSql = `
        INSERT INTO page_stats (slug, views, likes, updated_at)
        VALUES (?, 0, 1, datetime('now'))
        ON CONFLICT(slug) DO UPDATE SET
          likes = likes + 1,
          updated_at = datetime('now')
      `;

      await env.DB.prepare(upsertLikeSql).bind(slug).run();
    }

    const freshStats = await readStatsFromD1(env.DB, slug);
    return jsonResponse(freshStats, 200);
  } catch (error) {
    if (isMissingTableError(error)) {
      return jsonResponse(
        buildFallbackStats(
          slug,
          action,
          'D1 数据表尚未初始化，请先在 Cloudflare D1 Console 执行 db/schema.sql。',
        ),
        200,
      );
    }

    console.error('[api/stats POST] D1 error:', error);
    return jsonResponse({ error: '更新统计数据失败，请稍后重试。' }, 500);
  }
};
