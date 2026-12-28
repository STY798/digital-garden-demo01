import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '../../config/site';
import { renderOgImage, type OgInput } from '../../lib/og';
import { formatDate, getPublishedPosts } from '../../lib/posts';

export const prerender = true;

function toAsciiSafe(value: string, fallback: string): string {
  const cleaned = value
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const siteHost = new URL(SITE.url).host;
  const authorFooter = `${toAsciiSafe(SITE.authorEn, 'Author')} / ${toAsciiSafe(SITE.handle, '@garden')}`;
  const monogram = toAsciiSafe(SITE.avatarInitials, 'DG').slice(0, 3);

  const staticRoutes: Array<{ slug: string; og: OgInput }> = [
    {
      slug: 'home',
      og: {
        eyebrow: 'DIGITAL GARDEN // HOME',
        title: toAsciiSafe(SITE.ogDefaultTitle, 'Personal Digital Garden'),
        subtitle: toAsciiSafe(
          SITE.ogDefaultSubtitle,
          'Static-first Astro 7 essays, projects, and edge engineering notes.',
        ),
        footerLeft: siteHost,
        footerRight: authorFooter,
        monogram,
      },
    },
    {
      slug: 'blog',
      og: {
        eyebrow: 'WRITING // ESSAYS & NOTES',
        title: 'Engineering Essays & Field Notes',
        subtitle:
          'Long-form notes on Astro Islands, Cloudflare D1, web performance, and calm digital craft.',
        footerLeft: `${siteHost}/blog`,
        footerRight: authorFooter,
        monogram,
      },
    },
    {
      slug: 'projects',
      og: {
        eyebrow: 'PROJECTS // SELECTED WORK',
        title: 'Selected Projects & Experiments',
        subtitle:
          'Zero-ops edge tools, static publishing pipelines, and open-source web experiments.',
        footerLeft: `${siteHost}/projects`,
        footerRight: authorFooter,
        monogram,
      },
    },
    {
      slug: 'about',
      og: {
        eyebrow: 'ABOUT // PROFILE',
        title: toAsciiSafe(SITE.authorEn, 'About'),
        subtitle:
          'Engineering principles, career timeline, and the architecture behind this digital garden.',
        footerLeft: `${siteHost}/about`,
        footerRight: authorFooter,
        monogram,
      },
    },
    {
      slug: 'now',
      og: {
        eyebrow: 'NOW // CURRENT FOCUS',
        title: 'What I Am Focusing On Now',
        subtitle:
          'Current work priorities, books on the desk, and active technical explorations.',
        footerLeft: `${siteHost}/now`,
        footerRight: authorFooter,
        monogram,
      },
    },
    {
      slug: 'uses',
      og: {
        eyebrow: 'USES // TOOLKIT',
        title: 'Hardware, Software & Edge Stack',
        subtitle:
          'The daily machines, editors, CLI utilities, and cloud services behind my workflow.',
        footerLeft: `${siteHost}/uses`,
        footerRight: authorFooter,
        monogram,
      },
    },
    {
      slug: 'contact',
      og: {
        eyebrow: 'CONTACT // EDGE INBOX',
        title: 'Get in Touch',
        subtitle:
          'Privacy-first contact form backed by Cloudflare Pages Functions and D1 SQLite.',
        footerLeft: `${siteHost}/contact`,
        footerRight: authorFooter,
        monogram,
      },
    },
  ];

  const posts = await getPublishedPosts();
  const postRoutes = posts.map((post) => {
    const asciiTags = post.data.tags
      .map((tag) => toAsciiSafe(tag, ''))
      .filter(Boolean)
      .slice(0, 3);

    const formattedDate = formatDate(post.data.pubDate);
    const eyebrow =
      asciiTags.length > 0
        ? `ARTICLE // ${asciiTags.join(' / ').toUpperCase()}`
        : 'ARTICLE // DIGITAL GARDEN';

    return {
      slug: `blog/${post.id}`,
      og: {
        eyebrow,
        title: toAsciiSafe(post.data.ogTitle, post.id.replace(/-/g, ' ')),
        subtitle: `Published ${formattedDate} - ${toAsciiSafe(SITE.ogDefaultTitle, 'Digital Garden')}`,
        footerLeft: `${siteHost}/blog/${post.id}`,
        footerRight: `${formattedDate} / ${toAsciiSafe(SITE.handle, '@garden')}`,
        monogram,
      } satisfies OgInput,
    };
  });

  return [...staticRoutes, ...postRoutes].map((entry) => ({
    params: { slug: entry.slug },
    props: { og: entry.og },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { og } = props as { og: OgInput };
  const png = await renderOgImage(og);
  const body = new Uint8Array(png.byteLength);
  body.set(png);

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
