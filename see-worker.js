// ============================================================
// see.199105.xyz — 短链资源展示站
// 数据来自 crimson-scene-f1a2 的 /api/public-shorts（同一个 Redis 短链库）
// 安全：浏览器只访问本 Worker 的 /api/shorts，需带页面内嵌的签名令牌；
//       本 Worker 再用 env.SITE_TOKEN 调上游接口，令牌不下发到浏览器。
// ============================================================

const UPSTREAM = 'https://pub.199105.xyz/api/public-shorts';
const PAGE_SIZE = 10;
const CATS = {
  movie: { label: '电影', icon: 'M4 3h16v18H4z M8 3v18 M16 3v18 M4 8h16 M4 16h16' },
  tv: { label: '电视剧', icon: 'M3 5h18v12H3z M8 21h8 M12 17v4' },
  file: { label: '文件', icon: 'M6 2h8l5 5v15H6z M14 2v6h5 M9 13h7 M9 17h7' },
};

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

function icon(path) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
}

function htmlPage(token) {
  const nav = Object.keys(CATS).map((id, i) =>
    '<button class="nav-item' + (i === 0 ? ' active' : '') + '" type="button" data-cat="' + id + '">' +
    icon(CATS[id].icon) + '<span>' + CATS[id].label + '</span><b class="badge" id="count-' + id + '">·</b></button>'
  ).join('');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
<meta name="theme-color" content="#0b0d13"/>
<title>SEE · 短链资源库</title>
<style>
:root{color-scheme:dark;--bg:#0b0d13;--side:#10131c;--panel:#121620;--panel2:#161b27;--line:#242a38;--ink:#e8ecf6;--muted:#8b93a7;--accent:#5b7cfa;--accent2:#7d95ff}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;min-height:100%;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
button,input{font:inherit}
.app{display:flex;min-height:100vh}
.side{width:212px;flex:none;background:var(--side);border-right:1px solid var(--line);display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:11px;padding:22px 20px;border-bottom:1px solid var(--line)}
.brand-logo{width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#5b7cfa,#9b6df7);display:grid;place-items:center;font-weight:800;font-size:18px;color:#fff}
.brand b{display:block;font-size:15px;letter-spacing:.14em}
.brand small{display:block;font-size:11px;color:var(--muted);margin-top:2px}
.nav{padding:14px 10px;display:flex;flex-direction:column;gap:5px}
.nav-item{display:flex;align-items:center;gap:11px;width:100%;padding:11px 12px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--muted);cursor:pointer;text-align:left;font-size:14px}
.nav-item svg{width:18px;height:18px;flex:none}
.nav-item:hover{background:var(--panel);color:var(--ink)}
.nav-item.active{background:rgba(91,124,250,.14);border-color:rgba(91,124,250,.35);color:#cdd8ff;font-weight:600}
.badge{margin-left:auto;font-size:11px;font-weight:700;color:var(--muted);background:var(--panel2);border-radius:20px;padding:2px 7px;min-width:24px;text-align:center}
.nav-item.active .badge{background:var(--accent);color:#fff}
.side-foot{margin-top:auto;padding:16px 20px;border-top:1px solid var(--line);font-size:11px;color:var(--muted);display:flex;align-items:center;gap:7px}
.dot{width:7px;height:7px;border-radius:50%;background:#37c98b;box-shadow:0 0 0 3px rgba(55,201,139,.13)}
.main{flex:1;min-width:0;padding:26px 30px 48px}
.top{display:flex;align-items:flex-end;gap:18px;flex-wrap:wrap}
.top h1{font-size:22px;margin:0 0 4px;font-weight:700}
.top p{margin:0;font-size:12px;color:var(--muted)}
.search{margin-left:auto;flex:1 1 320px;max-width:520px;display:flex;align-items:center;gap:9px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:0 13px;min-width:0}
.search:focus-within{border-color:var(--accent)}
.search svg{width:17px;height:17px;color:var(--muted);flex:none}
.search input{flex:1;min-width:0;height:42px;border:0;outline:0;background:transparent;color:var(--ink);font-size:16px}
.search input::placeholder{color:#6f788d}
.meta{margin:18px 0 12px;font-size:12px;color:var(--muted)}
.list{display:flex;flex-direction:column;gap:10px}
.card{display:flex;align-items:center;gap:14px;background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:14px 16px;transition:border-color .15s,transform .15s}
.card:hover{border-color:#39435c;transform:translateY(-1px)}
.card-main{flex:1;min-width:0}
.title{font-size:15px;font-weight:650;line-height:1.4;word-break:break-all;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cat{font-size:11px;font-weight:600;padding:2px 8px;border-radius:20px;border:1px solid var(--accent);color:var(--accent2);background:rgba(91,124,250,.1);white-space:nowrap}
.cat-file{border-color:#d29955;color:#e3b571;background:rgba(210,153,85,.1)}
.cat-tv{border-color:#52b6a2;color:#6fd6c1;background:rgba(82,182,162,.1)}
.short{display:block;margin-top:7px;color:var(--accent2);font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;text-decoration:none;word-break:break-all}
.short:hover{text-decoration:underline}
.target{margin-top:5px;color:var(--muted);font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.foot{margin-top:8px;font-size:11px;color:#6f788d}
.open{flex:none;width:34px;height:34px;border-radius:9px;border:1px solid var(--line);display:grid;place-items:center;color:var(--muted);text-decoration:none}
.open:hover{color:var(--accent2);border-color:var(--accent)}
.open svg{width:17px;height:17px}
.more{display:block;margin:22px auto 0;padding:11px 30px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer;font-size:13px}
.more:hover{border-color:var(--accent);color:var(--accent2)}
.more:disabled{opacity:.55;cursor:default}
.empty{padding:50px 0;text-align:center;color:var(--muted);font-size:13px}
@media(max-width:760px){
  .app{display:block}
  .side{position:static;width:100%;height:auto;border-right:0;border-bottom:1px solid var(--line);flex-direction:row;align-items:center;padding:0 12px;overflow-x:auto}
  .brand{padding:12px 8px;border-bottom:0;flex:none}
  .brand small{display:none}
  .nav{flex-direction:row;padding:8px 4px;gap:4px}
  .nav-item{width:auto;padding:8px 10px;font-size:12px;white-space:nowrap}
  .badge{display:none}
  .side-foot{display:none}
  .main{padding:18px 14px 36px}
  .search{margin-left:0;max-width:none;flex-basis:100%}
  .top h1{font-size:19px}
}
</style>
</head>
<body>
<div class="app">
  <aside class="side">
    <div class="brand"><span class="brand-logo">S</span><div><b>SEE</b><small>短链资源库</small></div></div>
    <nav class="nav" id="nav">${nav}</nav>
    <div class="side-foot"><span class="dot"></span>数据已连接 · 线上库</div>
  </aside>
  <main class="main">
    <div class="top">
      <div><h1 id="title">电影</h1><p id="subtitle">按添加时间排序 · 每页 10 条</p></div>
      <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" autocomplete="off" placeholder="搜索名称 / 短链 / 目标网址 / 类别（全量）"/></label>
    </div>
    <div class="meta" id="meta">正在读取…</div>
    <div class="list" id="list"></div>
    <button class="more" id="more" type="button" hidden>加载更多</button>
    <div class="empty" id="empty" hidden>没有找到匹配的短链</div>
  </main>
</div>
<script>
var PAGE_TOKEN = ${JSON.stringify(token)};
var state = { cat: 'movie', q: '', offset: 0, total: 0, loading: false };
var $ = function (id) { return document.getElementById(id); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function when(iso) {
  var d = new Date(iso || '');
  if (isNaN(d.getTime())) return '';
  var p = function (n) { return String(n).padStart(2, '0'); };
  return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
var LABEL = { movie: '电影', tv: '电视剧', file: '文件' };
function render(items, appended) {
  var list = $('list');
  var html = items.map(function (it) {
    var cls = 'cat' + (it.category === 'tv' || it.category === 'file' ? '-' + it.category : '');
    var label = LABEL[it.category] || '未分类';
    return '<article class="card"><div class="card-main">' +
      '<div class="title">' + esc(it.name) + '<span class="' + cls + '">' + label + '</span></div>' +
      '<a class="short" href="' + esc(it.shortUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(it.shortUrl) + '</a>' +
      '<div class="target">目标：' + esc(it.url || '—') + '</div>' +
      '<div class="foot">' + esc(when(it.created)) + ' · 点击 ' + (Number(it.hits) || 0) + ' 次 · 短码 ' + esc(it.shortCode) + '</div>' +
      '</div><a class="open" href="' + esc(it.shortUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="打开短链">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a></article>';
  }).join('');
  list.innerHTML = appended ? list.innerHTML + html : html;
  $('empty').hidden = !!items.length || list.children.length > 0;
  $('more').hidden = state.offset >= state.total;
  $('meta').textContent = state.q
    ? '全量搜索 · 共 ' + state.total + ' 条结果'
    : LABEL[state.cat] + ' · 共 ' + state.total + ' 条';
}
function load(reset) {
  if (state.loading) return;
  state.loading = true;
  var btn = $('more');
  btn.disabled = true; btn.textContent = '读取中…';
  var offset = reset ? 0 : state.offset;
  var category = state.q ? '' : state.cat;
  var params = '?category=' + encodeURIComponent(category) + '&q=' + encodeURIComponent(state.q) +
    '&offset=' + offset + '&limit=' + ${PAGE_SIZE};
  fetch('/api/shorts' + params, { headers: { 'X-Page-Token': PAGE_TOKEN } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      state.total = Number(d.total) || 0;
      state.offset = offset + (d.items || []).length;
      render(d.items || [], !reset);
    })
    .catch(function (e) {
      // 页面令牌有效期 1 小时，过期后静默刷新页面换一枚新令牌
      if (e.message.indexOf('403') >= 0) { location.reload(); return; }
      $('meta').textContent = '读取失败：' + e.message;
    })
    .finally(function () {
      state.loading = false;
      btn.disabled = false; btn.textContent = '加载更多';
    });
}
function counts() {
  Object.keys(LABEL).forEach(function (cat) {
    fetch('/api/shorts?category=' + cat + '&limit=1', { headers: { 'X-Page-Token': PAGE_TOKEN } })
      .then(function (r) { return r.json(); })
      .then(function (d) { $('count-' + cat).textContent = Number(d.total) || 0; })
      .catch(function () {});
  });
}
$('nav').addEventListener('click', function (e) {
  var btn = e.target.closest('.nav-item');
  if (!btn) return;
  state.cat = btn.dataset.cat;
  state.q = ''; $('q').value = '';
  Array.prototype.forEach.call(document.querySelectorAll('.nav-item'), function (b) { b.classList.toggle('active', b === btn); });
  $('title').textContent = LABEL[state.cat];
  $('subtitle').textContent = '按添加时间排序 · 每页 10 条';
  load(true);
});
$('more').addEventListener('click', function () { load(false); });
var timer;
$('q').addEventListener('input', function (e) {
  clearTimeout(timer);
  timer = setTimeout(function () {
    state.q = e.target.value.trim();
    $('title').textContent = state.q ? '搜索结果' : LABEL[state.cat];
    $('subtitle').textContent = state.q ? '全量短链数据 · 不受左侧分类限制' : '按添加时间排序 · 每页 10 条';
    load(true);
  }, 260);
});
counts();
load(true);
</script>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    if (host !== 'see.199105.xyz' && !host.endsWith('.workers.dev')) {
      return new Response('Not Found', { status: 404 });
    }

    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });

    if (url.pathname === '/api/shorts') {
      if (!(await pageTokenValid(request.headers.get('X-Page-Token'), env))) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
      const upstream = new URL(UPSTREAM);
      for (const key of ['category', 'q', 'offset', 'limit']) {
        const v = url.searchParams.get(key);
        if (v != null) upstream.searchParams.set(key, v);
      }
      try {
        const res = await fetch(upstream.toString(), {
          headers: { 'X-Site-Token': env.SITE_TOKEN, 'User-Agent': 'see-site/1.0' },
        });
        const text = await res.text();
        return new Response(text, {
          status: res.status,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      } catch (e) {
        return new Response(JSON.stringify({ error: '上游读取失败：' + (e.message || e) }), {
          status: 502, headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
    }

    if (url.pathname !== '/') return new Response('Not Found', { status: 404 });
    const ts = Date.now();
    const sig = await sign(ts, env.SITE_TOKEN);
    return new Response(htmlPage(ts + '.' + sig), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    });
  },
};
