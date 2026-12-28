import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type CSSProperties, type ReactNode } from 'react';
import { Resvg } from '@resvg/resvg-js';
import satori, { type Font } from 'satori';

export interface OgInput {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  footerLeft?: string;
  footerRight?: string;
  monogram?: string;
}

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

let cachedFonts: Font[] | null = null;

function loadFonts(): Font[] {
  if (cachedFonts) return cachedFonts;

  const root = process.cwd();
  const jakartaBase = join(
    root,
    'node_modules/@fontsource/plus-jakarta-sans/files',
  );
  const monoBase = join(root, 'node_modules/@fontsource/jetbrains-mono/files');

  cachedFonts = [
    {
      name: 'Plus Jakarta Sans',
      data: readFileSync(
        join(jakartaBase, 'plus-jakarta-sans-latin-400-normal.woff2'),
      ),
      weight: 400,
      style: 'normal',
    },
    {
      name: 'Plus Jakarta Sans',
      data: readFileSync(
        join(jakartaBase, 'plus-jakarta-sans-latin-600-normal.woff2'),
      ),
      weight: 600,
      style: 'normal',
    },
    {
      name: 'Plus Jakarta Sans',
      data: readFileSync(
        join(jakartaBase, 'plus-jakarta-sans-latin-700-normal.woff2'),
      ),
      weight: 700,
      style: 'normal',
    },
    {
      name: 'JetBrains Mono',
      data: readFileSync(
        join(monoBase, 'jetbrains-mono-latin-400-normal.woff2'),
      ),
      weight: 400,
      style: 'normal',
    },
  ];

  return cachedFonts;
}

function getTitleFontSize(title: string): number {
  const length = title.trim().length;
  if (length <= 28) return 60;
  if (length <= 44) return 52;
  if (length <= 64) return 44;
  return 38;
}

function truncateText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 3).trimEnd()}...`;
}

function box(style: CSSProperties, ...children: ReactNode[]): ReactNode {
  return createElement('div', { style }, ...children);
}

export async function renderOgImage(input: OgInput): Promise<Uint8Array> {
  const title = truncateText(input.title, 96);
  const subtitle = input.subtitle ? truncateText(input.subtitle, 150) : undefined;
  const eyebrow = truncateText(input.eyebrow ?? 'DIGITAL GARDEN', 64);
  const footerLeft = truncateText(
    input.footerLeft ?? 'digital-garden-demo01.pages.dev',
    56,
  );
  const footerRight = truncateText(input.footerRight ?? '@linyu.dev', 40);
  const monogram = truncateText(input.monogram ?? 'LY', 3);

  const tree = box(
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      display: 'flex',
      boxSizing: 'border-box',
      padding: 46,
      backgroundColor: '#0e1116',
      backgroundImage:
        'radial-gradient(circle at 88% 12%, rgba(16, 185, 129, 0.17) 0%, rgba(16, 185, 129, 0.05) 34%, rgba(14, 17, 22, 0) 68%), radial-gradient(circle at 12% 90%, rgba(45, 212, 191, 0.08) 0%, rgba(14, 17, 22, 0) 52%)',
      fontFamily: 'Plus Jakarta Sans',
      color: '#eef2f6',
    },
    box(
      {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
        padding: '50px 58px 42px 58px',
        borderRadius: 24,
        backgroundColor: '#141922',
        border: '1px solid rgba(230, 235, 242, 0.13)',
      },
      // Top hairline emerald-teal accent bar
      box({
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 4,
        backgroundImage:
          'linear-gradient(90deg, #0d7c66 0%, #10b981 36%, #2dd4bf 62%, rgba(45, 212, 191, 0) 100%)',
      }),

      // Header: botanical emblem mark + monospace eyebrow
      box(
        {
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        },
        box(
          {
            width: 36,
            height: 36,
            borderRadius: 9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.38)',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: '#34d399',
          },
          monogram,
        ),
        box(
          {
            fontFamily: 'JetBrains Mono',
            fontSize: 16,
            fontWeight: 400,
            letterSpacing: '0.11em',
            color: '#34d399',
          },
          eyebrow,
        ),
      ),

      // Main typography block
      box(
        {
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          marginTop: 12,
          marginBottom: 12,
        },
        box(
          {
            fontFamily: 'Plus Jakarta Sans',
            fontSize: getTitleFontSize(title),
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            color: '#f1f5f9',
            maxWidth: 960,
          },
          title,
        ),
        subtitle
          ? box(
              {
                fontFamily: 'Plus Jakarta Sans',
                fontSize: 23,
                fontWeight: 400,
                lineHeight: 1.48,
                color: '#98a4b5',
                maxWidth: 920,
              },
              subtitle,
            )
          : null,
      ),

      // Footer bar
      box(
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 26,
          borderTop: '1px solid rgba(230, 235, 242, 0.10)',
        },
        box(
          {
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          },
          box({
            width: 10,
            height: 10,
            borderRadius: 3,
            backgroundColor: '#10b981',
          }),
          box(
            {
              fontFamily: 'JetBrains Mono',
              fontSize: 17,
              fontWeight: 400,
              color: '#cbd5e1',
            },
            footerLeft,
          ),
        ),
        box(
          {
            fontFamily: 'JetBrains Mono',
            fontSize: 17,
            fontWeight: 400,
            color: '#8b97a8',
          },
          footerRight,
        ),
      ),
    ),
  );

  const svg = await satori(tree, {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: loadFonts(),
  });

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: OG_WIDTH,
    },
    font: {
      loadSystemFonts: false,
    },
  });

  const rendered = resvg.render();
  return new Uint8Array(rendered.asPng());
}
