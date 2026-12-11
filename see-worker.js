// ============================================================
// see.199105.xyz — 短链资源展示站
// 数据来自 crimson-scene-f1a2 的 /api/public-shorts（同一个 Redis 短链库）
// 安全：浏览器只访问本 Worker 的 /api/shorts、/api/douban，需带页面内嵌的签名令牌；
//       本 Worker 再用 env.SITE_TOKEN 调上游接口，令牌不下发到浏览器。
// 前端：Vue 3 + Vite + Tailwind 4 + daisyUI 5，构建产物在 see-web/dist，
//       由 Workers 静态资源（ASSETS 绑定）托管；本 Worker 只处理 API 与首页令牌注入。
// ============================================================

const UPSTREAM = 'https://pub.199105.xyz/api/public-shorts';
const DOUBAN_API = 'https://pub.199105.xyz/api/douban-search';

const ICONS = {
  all: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a2 2 0 0 0 0-1.83Z"/><path d="m6.08 9.5-3.5 1.6a2 2 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a2 2 0 0 0 0-1.83l-3.5-1.59"/><path d="m6.08 14.5-3.5 1.6a2 2 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a2 2 0 0 0 0-1.83l-3.5-1.59"/>',
};

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5b7cfa"/><stop offset="1" stop-color="#9b6df7"/></linearGradient></defs>
<rect width="64" height="64" rx="16" fill="url(#g)"/>
<g transform="translate(8 8) scale(2)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS.all}</g>
</svg>`;

async function sign(ts, secret) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const buf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(String(ts)));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function pageTokenValid(header, env) {
  const parts = String(header || '').split('.');
  const ts = parts[0] || '';
  const sig = parts[1] || '';
  if (!/^\d{13}$/.test(ts) || !/^[0-9a-f]{64}$/.test(sig)) return false;
  if (Math.abs(Date.now() - Number(ts)) > 60 * 60 * 1000) return false;
  return (await sign(ts, env.SITE_TOKEN)) === sig;
}

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    if (host !== 'see.199105.xyz' && !host.endsWith('.workers.dev')) {
      return new Response('Not Found', { status: 404 });
    }

    // ---------- API ----------
    if (url.pathname === '/api/shorts' || url.pathname === '/api/douban') {
      if (!(await pageTokenValid(request.headers.get('X-Page-Token'), env))) {
        return jsonError('Forbidden', 403);
      }
      const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
      let upstream;
      if (url.pathname === '/api/shorts') {
        upstream = new URL(UPSTREAM);
        for (const key of ['category', 'q', 'offset', 'limit']) {
          const v = url.searchParams.get(key);
          if (v != null) upstream.searchParams.set(key, v);
        }
      } else {
        const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
        if (!q) return jsonError('缺少片名', 400);
        upstream = new URL(DOUBAN_API);
        upstream.searchParams.set('q', q);
        for (const key of ['year', 'oq']) {
          const v = url.searchParams.get(key);
          if (v) upstream.searchParams.set(key, v.slice(0, 100));
        }
      }
      try {
        const res = await fetch(upstream.toString(), {
          headers: {
            'X-Site-Token': env.SITE_TOKEN,
            'Origin': 'https://note.199105.xyz',
            'User-Agent': 'see-site/2.0',
          },
        });
        return new Response(await res.text(), { status: res.status, headers: jsonHeaders });
      } catch (e) {
        return jsonError('上游读取失败：' + (e.message || e), 502);
      }
    }

    // ---------- 首页：注入页面令牌 ----------
    if (url.pathname === '/') {
      const ts = Date.now();
      const sig = await sign(ts, env.SITE_TOKEN);
      const token = ts + '.' + sig;

      if (env.ASSETS) {
        // 注意：必须用纯字符串构造 Request；
        // 若沿用原 request 作 init，会带上原头与方法，/index.html 被重定向成 307。
        const res = await env.ASSETS.fetch(
          new Request(new URL('/index.html', url).toString())
        );
        if (res.ok) {
          const html = (await res.text()).replace('"__SEE_TOKEN__"', JSON.stringify(token));
          return new Response(html, {
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Referrer-Policy': 'strict-origin-when-cross-origin',
            },
          });
        }
      }
      // 静态资源不可用时的兜底页
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>SEE</title>' +
          '<div style="font-family:system-ui;padding:40px;text-align:center">' +
          '<h1>SEE · 短链资源库</h1><p>静态资源未部署，请先构建 see-web 并重新部署。</p></div>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    // ---------- 其余静态资源 ----------
    if (env.ASSETS) {
      const res = await env.ASSETS.fetch(request);
      if (res.status !== 404) return res;
    }
    if (url.pathname === '/favicon.svg') {
      return new Response(FAVICON_SVG, {
        headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
      });
    }
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    return new Response('Not Found', { status: 404 });
  },
};
