export interface Env {
  DB?: D1Database;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

function isMissingTableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /no such table/i.test(message);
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

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse(
      { ok: false, error: '请求格式不正确，请重新提交表单。' },
      400,
    );
  }

  if (!payload || typeof payload !== 'object') {
    return jsonResponse(
      { ok: false, error: '请求内容为空，请填写表单后再提交。' },
      400,
    );
  }

  const body = payload as Record<string, unknown>;

  // Honeypot anti-spam trap: silently succeed without writing to D1
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return jsonResponse(
      {
        ok: true,
        mode: env.DB ? 'd1' : 'fallback',
        message: '留言已收到，感谢你的来信！',
      },
      200,
    );
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (name.length < 1 || name.length > 80) {
    return jsonResponse(
      { ok: false, error: '请填写你的称呼（1 到 80 个字符）。' },
      400,
    );
  }

  if (email.length === 0 || email.length > 120 || !EMAIL_PATTERN.test(email)) {
    return jsonResponse(
      { ok: false, error: '请填写有效的电子邮箱地址（不超过 120 个字符）。' },
      400,
    );
  }

  if (message.length < 5 || message.length > 2000) {
    return jsonResponse(
      { ok: false, error: '留言内容长度需在 5 到 2000 个字符之间。' },
      400,
    );
  }

  if (!env.DB) {
    return jsonResponse(
      {
        ok: true,
        mode: 'fallback',
        message:
          '当前为本地预览模式（未绑定 D1），表单校验已通过。部署到 Cloudflare 并绑定 D1 后将自动持久化存储。',
      },
      200,
    );
  }

  try {
    await env.DB.prepare(
      'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
    )
      .bind(name, email, message)
      .run();

    return jsonResponse(
      {
        ok: true,
        mode: 'd1',
        message: '留言已安全送达边缘数据库，我会尽快回复你。',
      },
      200,
    );
  } catch (error) {
    if (isMissingTableError(error)) {
      return jsonResponse(
        {
          ok: false,
          error:
            '边缘数据库尚未初始化数据表，请先在 Cloudflare D1 Console 中执行 db/schema.sql。',
        },
        503,
      );
    }

    console.error('[api/contact POST] D1 error:', error);
    return jsonResponse(
      { ok: false, error: '留言保存失败，请稍后重试。' },
      500,
    );
  }
};
