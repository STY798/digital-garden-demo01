import { useEffect, useId, useRef, useState } from 'react';

export interface ArticleStatsProps {
  slug: string;
}

type SyncMode = 'loading' | 'd1' | 'fallback';

interface StatsPayload {
  slug: string;
  views: number;
  likes: number;
  siteViews?: number;
  mode: 'd1' | 'fallback';
  detail?: string;
}

interface LocalDemoStats {
  views: number;
  likes: number;
}

function hashSlug(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getDemoStorageKey(slug: string): string {
  return `garden:demo-stats:${slug}`;
}

function getLikedStorageKey(slug: string): string {
  return `garden:liked:${slug}`;
}

function readLocalLiked(slug: string): boolean {
  try {
    return window.localStorage.getItem(getLikedStorageKey(slug)) === '1';
  } catch {
    return false;
  }
}

function writeLocalLiked(slug: string): void {
  try {
    window.localStorage.setItem(getLikedStorageKey(slug), '1');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function readOrSeedDemoStats(slug: string, incrementView: boolean): LocalDemoStats {
  const seed = hashSlug(slug);
  const fallback: LocalDemoStats = {
    views: 96 + (seed % 140),
    likes: 12 + (seed % 26),
  };

  try {
    const raw = window.localStorage.getItem(getDemoStorageKey(slug));
    const parsed = raw ? (JSON.parse(raw) as Partial<LocalDemoStats>) : null;
    const base: LocalDemoStats = {
      views: typeof parsed?.views === 'number' && parsed.views >= 0 ? parsed.views : fallback.views,
      likes: typeof parsed?.likes === 'number' && parsed.likes >= 0 ? parsed.likes : fallback.likes,
    };
    const next: LocalDemoStats = {
      views: incrementView ? base.views + 1 : base.views,
      likes: base.likes,
    };
    window.localStorage.setItem(getDemoStorageKey(slug), JSON.stringify(next));
    return next;
  } catch {
    return {
      views: incrementView ? fallback.views + 1 : fallback.views,
      likes: fallback.likes,
    };
  }
}

function saveDemoStats(slug: string, stats: LocalDemoStats): void {
  try {
    window.localStorage.setItem(getDemoStorageKey(slug), JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

function isStatsPayload(data: unknown): data is StatsPayload {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.views === 'number' &&
    typeof candidate.likes === 'number' &&
    (candidate.mode === 'd1' || candidate.mode === 'fallback')
  );
}

async function parseJsonIfOk(response: Response): Promise<StatsPayload | null> {
  if (!response.ok) return null;
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return null;
  try {
    const data: unknown = await response.json();
    return isStatsPayload(data) ? data : null;
  } catch {
    return null;
  }
}

export default function ArticleStats({ slug }: ArticleStatsProps) {
  const headingId = useId();
  const statusId = useId();
  const [views, setViews] = useState<number | null>(null);
  const [likes, setLikes] = useState<number | null>(null);
  const [mode, setMode] = useState<SyncMode>('loading');
  const [liked, setLiked] = useState<boolean>(false);
  const [submittingLike, setSubmittingLike] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');
  const recordedSlugRef = useRef<string | null>(null);

  useEffect(() => {
    setLiked(readLocalLiked(slug));
  }, [slug]);

  useEffect(() => {
    if (recordedSlugRef.current === slug) return;
    recordedSlugRef.current = slug;

    let cancelled = false;

    async function syncInitialStats() {
      try {
        const postRes = await fetch('/api/stats', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug, action: 'view' }),
        });
        const postData = await parseJsonIfOk(postRes);
        if (!cancelled && postData) {
          setViews(postData.views);
          setLikes(postData.likes);
          setMode(postData.mode);
          if (postData.detail) setAnnouncement(postData.detail);
          return;
        }
      } catch {
        // Fall through to GET fallback
      }

      try {
        const getRes = await fetch(`/api/stats?slug=${encodeURIComponent(slug)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        const getData = await parseJsonIfOk(getRes);
        if (!cancelled && getData) {
          setViews(getData.views);
          setLikes(getData.likes);
          setMode(getData.mode);
          if (getData.detail) setAnnouncement(getData.detail);
          return;
        }
      } catch {
        // Fall through to local preview demo state
      }

      if (!cancelled) {
        const demo = readOrSeedDemoStats(slug, true);
        setViews(demo.views);
        setLikes(demo.likes);
        setMode('fallback');
      }
    }

    void syncInitialStats();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function handleLike() {
    if (submittingLike) return;

    if (liked) {
      setAnnouncement('你已经赞过这篇文章，感谢你的认可。');
      return;
    }

    setSubmittingLike(true);
    const currentViews = views ?? 0;
    const currentLikes = likes ?? 0;

    try {
      const response = await fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, action: 'like' }),
      });
      const data = await parseJsonIfOk(response);

      if (data) {
        const nextLikes =
          data.mode === 'd1' ? data.likes : Math.max(data.likes, currentLikes + 1);
        setViews(data.views);
        setLikes(nextLikes);
        setMode(data.mode);
        setLiked(true);
        writeLocalLiked(slug);
        setAnnouncement(
          data.mode === 'd1'
            ? `已赞，当前共 ${nextLikes} 次赞（已同步至 Cloudflare D1）。`
            : `已赞，当前共 ${nextLikes} 次赞（本地预览模式）。`
        );
        setSubmittingLike(false);
        return;
      }
    } catch {
      // Fall through to local preview increment
    }

    const nextLikes = currentLikes + 1;
    setLikes(nextLikes);
    setMode('fallback');
    setLiked(true);
    writeLocalLiked(slug);
    saveDemoStats(slug, { views: currentViews, likes: nextLikes });
    setAnnouncement(`已赞，当前共 ${nextLikes} 次赞（本地预览演示模式）。`);
    setSubmittingLike(false);
  }

  const modeLabel =
    mode === 'd1'
      ? '边缘数据库 D1 实时同步'
      : mode === 'fallback'
        ? '本地预览演示模式'
        : '正在同步阅读统计…';

  return (
    <section
      className="article-stats spotlight-card"
      aria-labelledby={headingId}
      data-mode={mode}
    >
      <div className="article-stats__main">
        <div className="article-stats__copy">
          <h2 id={headingId} className="article-stats__title">
            这篇文章对你有启发吗？
          </h2>
          <div className="article-stats__metrics" aria-label="文章阅读与点赞统计">
            <span className="article-stats__metric">
              <span className="article-stats__metric-label">阅读</span>
              <strong className="article-stats__metric-value">
                {views !== null ? views.toLocaleString('zh-CN') : '—'}
              </strong>
            </span>
            <span className="article-stats__divider" aria-hidden="true">
              ·
            </span>
            <span className="article-stats__metric">
              <span className="article-stats__metric-label">点赞</span>
              <strong className="article-stats__metric-value">
                {likes !== null ? likes.toLocaleString('zh-CN') : '—'}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          className={`btn ${liked ? 'btn-primary' : 'btn-secondary'} article-stats__like-btn`}
          onClick={() => {
            void handleLike();
          }}
          disabled={submittingLike}
          aria-pressed={liked}
          aria-describedby={statusId}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={liked ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
          <span>{submittingLike ? '记录中…' : liked ? '已赞' : '觉得不错'}</span>
        </button>
      </div>

      <div className="article-stats__footer">
        <span className="article-stats__sync" data-sync-mode={mode}>
          <span className="article-stats__dot" aria-hidden="true" />
          <span>{modeLabel}</span>
        </span>
        <p id={statusId} className="article-stats__status" aria-live="polite">
          {announcement || '静态内容零 JS 渲染，仅此交互岛通过 /api/stats 与边缘数据库通信。'}
        </p>
      </div>
    </section>
  );
}
