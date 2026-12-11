// ============================================================
// see.199105.xyz — 短链资源展示站
// 数据来自 crimson-scene-f1a2 的 /api/public-shorts（同一个 Redis 短链库）
// 安全：浏览器只访问本 Worker 的 /api/shorts、/api/douban，需带页面内嵌的签名令牌；
//       本 Worker 再用 env.SITE_TOKEN 调上游接口，令牌不下发到浏览器。
// 图标：全部取自 Iconify（lucide / streamline-logos）的 SVG path，内联无外链。
// ============================================================

const UPSTREAM = 'https://pub.199105.xyz/api/public-shorts';
const DOUBAN_API = 'https://pub.199105.xyz/api/douban-search';
const PAGE_SIZE = 10;

const ICONS = {
  all: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m6.08 9.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59"/><path d="m6.08 14.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59"/>',
  movie: '<path d="m12.296 3.464 3.02 3.956M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3zM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm3.18-5.724 3.1 3.899"/>',
  tv: '<path d="m17 2-5 5-5-5"/><rect width="20" height="15" x="2" y="7" rx="2"/>',
  file: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  open: '<path d="M15 3h6v6m-11 5L21 3m-3 10v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  clock: '<path d="M12 6v6h4"/><circle cx="12" cy="12" r="10"/>',
  hits: '<path d="M14 4.1 12 6M5.1 8l-2.9-.8M6 12l-1.9 2M7.2 2.2 8 5.1m1.037 4.59a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z"/>',
  douban: '<path d="M5 1a4 4 0 0 0-4 4v14a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4V5a4 4 0 0 0-4-4zm.182 3.5a.34.34 0 0 0-.341.34v1.365c0 .188.153.34.34.34h13.637a.34.34 0 0 0 .341-.34V4.84a.34.34 0 0 0-.34-.341H5.181Zm.682 3.41a.34.34 0 0 1 .34-.342h11.591a.34.34 0 0 1 .341.341v6.477a.34.34 0 0 1-.34.341h-1.11l-.819 2.727h2.951a.34.34 0 0 1 .341.341v1.364a.34.34 0 0 1-.34.341H5.181a.34.34 0 0 1-.341-.34v-1.365a.34.34 0 0 1 .34-.34h2.596l-.532-1.597a.34.34 0 0 1 .323-.449h2.046a.34.34 0 0 1 .305.188l.928 1.857h1.945l1.09-2.727H6.206a.34.34 0 0 1-.341-.34V7.908Zm2.727 2.204v1.727a.5.5 0 0 0 .5.5h5.818a.5.5 0 0 0 .5-.5v-1.727a.5.5 0 0 0-.5-.5H9.091a.5.5 0 0 0-.5.5"/>',
};

const CATS = {
  all: { label: '全部', icon: 'all' },
  movie: { label: '电影', icon: 'movie' },
  tv: { label: '电视剧', icon: 'tv' },
  file: { label: '文件', icon: 'file' },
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

function icon(key, filled) {
  const attrs = filled
    ? 'fill="currentColor" stroke="none"'
    : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  return '<svg viewBox="0 0 24 24" aria-hidden="true" ' + attrs + '>' + (ICONS[key] || '') + '</svg>';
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
<link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
<title>SEE · 短链资源库</title>
<style>
:root{color-scheme:dark;--bg:#0b0d13;--side:#10131c;--panel:#121620;--panel2:#161b27;--line:#242a38;--ink:#e8ecf6;--muted:#8b93a7;--accent:#5b7cfa;--accent2:#7d95ff;--green:#45c95e}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;min-height:100%;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
button,input{font:inherit}
.app{display:flex;min-height:100vh}
.side{width:212px;flex:none;background:var(--side);border-right:1px solid var(--line);display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:11px;padding:22px 20px;border-bottom:1px solid var(--line)}
.brand-logo{width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#5b7cfa,#9b6df7);display:grid;place-items:center;color:#fff}
.brand-logo svg{width:19px;height:19px}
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
.dot{width:7px;height:7px;border-radius:50%;background:var(--green);box-shadow:0 0 0 3px rgba(69,201,139,.13)}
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
.cat-none{border-color:#5c657a;color:#9aa3b5;background:rgba(92,101,122,.1)}
.short{display:block;margin-top:7px;color:var(--accent2);font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;text-decoration:none;word-break:break-all}
.short:hover{text-decoration:underline}
.target{margin-top:5px;color:var(--muted);font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.foot{margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#6f788d}
.foot span{display:inline-flex;align-items:center;gap:4px}
.foot svg{width:12px;height:12px}
.acts{flex:none;display:flex;align-items:center;gap:6px}
.icon-btn{width:34px;height:34px;flex:none;border-radius:9px;border:1px solid var(--line);display:grid;place-items:center;color:var(--muted);text-decoration:none;background:transparent;transition:color .15s,border-color .15s}
.icon-btn svg{width:17px;height:17px}
.icon-btn:hover{color:var(--accent2);border-color:var(--accent)}
.db{border-color:rgba(69,201,139,.32);color:var(--green)}
.db svg{width:19px;height:19px}
.db:hover{color:#6ee184;border-color:var(--green)}
.more{display:block;margin:22px auto 0;padding:11px 30px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer;font-size:13px}
.more:hover:not(:disabled){border-color:var(--accent);color:var(--accent2)}
.more:disabled{opacity:.6;cursor:default}
.more.done{background:transparent;color:var(--muted)}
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
  .card{padding:12px}
}
</style>
</head>
<body>
<div class="app">
  <aside class="side">
    <div class="brand"><span class="brand-logo">${icon('all')}</span><div><b>SEE</b><small>短链资源库</small></div></div>
    <nav class="nav" id="nav">${nav}</nav>
    <div class="side-foot"><span class="dot"></span>数据已连接 · 线上库</div>
  </aside>
  <main class="main">
    <div class="top">
      <div><h1 id="title">全部</h1><p id="subtitle">按添加时间排序 · 每页 10 条</p></div>
      <label class="search">${icon('search')}<input id="q" type="search" autocomplete="off" placeholder="搜索名称 / 短链 / 目标网址 / 类别"/></label>
    </div>
    <div class="meta" id="meta">正在读取…</div>
    <div class="list" id="list"></div>
    <button class="more" id="more" type="button" hidden>加载更多</button>
    <div class="empty" id="empty" hidden>没有找到匹配的短链</div>
  </main>
</div>
<script>
var PAGE_TOKEN = ${JSON.stringify(token)};
var PAGE_SIZE = ${PAGE_SIZE};
var state = { cat: 'all', q: '', offset: 0, total: 0, loading: false, items: [] };
var $ = function (id) { return document.getElementById(id); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
var ICON = {
  clock: '${ICONS.clock}', hits: '${ICONS.hits}', open: '${ICONS.open}', douban: '${ICONS.douban}'
};
function ico(key, filled) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" ' + (filled ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + '>' + (ICON[key] || '') + '</svg>';
}
function when(iso) {
  var d = new Date(iso || '');
  if (isNaN(d.getTime())) return '';
  var p = function (n) { return String(n).padStart(2, '0'); };
  return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
var LABEL = { all: '全部', movie: '电影', tv: '电视剧', file: '文件' };

/* ---------- 豆瓣直达：沿用「看过/想看」的同款思路 ---------- */
var dbCache = {}, dbMissed = {};
try { dbCache = JSON.parse(localStorage.getItem('see-douban-ids') || '{}') || {}; } catch (e) {}
/* 名称常带「1080P内封字幕全6集 电视剧」这类后缀，豆瓣只认第一个空格前的正经片名 */
function dbTitle(it) {
  return String((it && it.name) || '').trim().replace('　', ' ').split(' ')[0];
}
function dbKey(it) {
  var name = dbTitle(it);
  var y = (name.match(/(19|20)[0-9]{2}/) || [''])[0];
  return name + '|' + y;
}
function dbMobile() { return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || ''); }
function dbLaunch(u) {
  if (!dbMobile()) return u;
  var s = String(u || '');
  var marker = 'movie.douban.com/subject/';
  var i = s.indexOf(marker);
  if (i < 0) return u;
  var id = (s.slice(i + marker.length).match(/^[0-9]+/) || [''])[0];
  return id ? 'https://www.douban.com/doubanapp/dispatch?uri=/movie/' + id + '/' : u;
}
function dbResolved(it) {
  var id = dbCache[dbKey(it)];
  return id ? dbLaunch('https://movie.douban.com/subject/' + id + '/') : null;
}
function dbFallback(it) {
  return 'https://search.douban.com/movie/subject_search?search_text=' + encodeURIComponent(dbTitle(it));
}
async function dbResolve(it) {
  var direct = dbResolved(it);
  if (direct) return direct;
  if (dbMissed[dbKey(it)]) return dbFallback(it);
  try {
    var title = dbTitle(it);
    var year = (title.match(/(19|20)[0-9]{2}/) || [''])[0];
    var params = '?q=' + encodeURIComponent(title) + '&year=' + encodeURIComponent(year);
    var r = await fetch('/api/douban' + params, { headers: { 'X-Page-Token': PAGE_TOKEN } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var d = await r.json();
    if (d && d.precise && d.id) {
      dbCache[dbKey(it)] = String(d.id);
      try { localStorage.setItem('see-douban-ids', JSON.stringify(dbCache)); } catch (e) {}
      return dbLaunch('https://movie.douban.com/subject/' + d.id + '/');
    }
    dbMissed[dbKey(it)] = 1;
    return (d && d.url) || dbFallback(it);
  } catch (e) { return dbFallback(it); }
}
function dbLoadingUrl(it) {
  var html = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>正在打开豆瓣…</title><style>' +
    '*{box-sizing:border-box}html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 38%,rgba(69,201,94,.12),#0b0d13 70%);color:#e8ecf6;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}' +
    '.wrap{text-align:center;padding:24px;max-width:90vw}.loader{position:relative;width:64px;height:64px;margin:0 auto 20px}.ring{position:absolute;inset:0;border:3px solid rgba(255,255,255,.13);border-top-color:#45c95e;border-radius:50%;animation:spin .8s linear infinite}.mark{position:absolute;inset:0;display:grid;place-items:center;font-size:22px;font-weight:600;color:#45c95e}@keyframes spin{to{transform:rotate(360deg)}}' +
    '.title{font-size:15px;line-height:1.5;word-break:break-all}.hint{margin-top:10px;font-size:12px;color:#8b93a7}</style></head><body><div class="wrap"><div class="loader"><div class="ring"></div><span class="mark">豆</span></div>' +
    '<div class="title">' + esc((it && it.name) || '') + '</div><div class="hint">' + (dbMobile() ? '正在打开豆瓣 App…' : '正在打开豆瓣…') + '</div></div></body></html>';
  return URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
}
function dbOpen(it) {
  var direct = dbResolved(it);
  if (direct) return window.open(direct, '_blank', 'noopener');
  var win = null, blob = null;
  try { blob = dbLoadingUrl(it); win = window.open(blob, '_blank'); if (blob) setTimeout(function () { URL.revokeObjectURL(blob); }, 60000); } catch (e) {}
  dbResolve(it).then(function (u) {
    if (win) { try { win.location.href = u; return; } catch (e) {} }
    window.open(u, '_blank', 'noopener');
  });
}
function bindDouban(start) {
  for (var i = start; i < state.items.length; i++) {
    var a = $('list').querySelector('[data-db-idx="' + i + '"]');
    if (!a) continue;
    var it = state.items[i];
    var direct = dbResolved(it);
    if (direct) { a.href = direct; a.dataset.dbReady = '1'; }
    a.onclick = function (e) { e.preventDefault(); dbOpen(state.items[Number(this.dataset.dbIdx)]); };
    if (!direct && !dbMissed[dbKey(it)]) {
      a.addEventListener('pointerenter', function () {
        if (this.dataset.dbWarm) return;
        this.dataset.dbWarm = '1';
        var self = this;
        dbResolve(state.items[Number(self.dataset.dbIdx)]).then(function (u) { self.href = u; self.dataset.dbReady = '1'; });
      }, { passive: true });
    }
  }
}
function prefetchDouban(start) {
  var i = start, n = state.items.length;
  function run() {
    if (i >= n) return;
    var idx = i++, it = state.items[idx];
    if (it && !dbResolved(it) && !dbMissed[dbKey(it)]) {
      dbResolve(it).then(function (u) {
        var a = $('list').querySelector('[data-db-idx="' + idx + '"]');
        if (a) { a.href = u; a.dataset.dbReady = '1'; }
      });
    }
    run();
  }
  for (var k = 0; k < 3; k++) run();
}

/* ---------- 列表与分页 ---------- */
function syncMore() {
  var btn = $('more');
  btn.hidden = state.total === 0;
  var done = state.offset >= state.total;
  btn.disabled = done;
  btn.textContent = done ? '已加载全部' : '加载更多';
  btn.classList.toggle('done', done);
  $('empty').hidden = state.total !== 0;
}
function render(items, appended) {
  if (!appended) state.items = [];
  var start = state.items.length;
  items.forEach(function (it) { state.items.push(it); });
  var html = items.map(function (it, j) {
    var idx = start + j;
    var cls = it.category === 'tv' || it.category === 'file' || it.category === 'movie' ? 'cat-' + it.category : 'cat-none';
    var label = LABEL[it.category] || '未分类';
    var db = it.category === 'movie' || it.category === 'tv'
      ? '<a class="icon-btn db" href="' + esc(dbFallback(it)) + '" data-db-idx="' + idx + '" title="在豆瓣查看" aria-label="在豆瓣查看">' + ico('douban', true) + '</a>'
      : '';
    return '<article class="card"><div class="card-main">' +
      '<div class="title">' + esc(it.name) + '<span class="' + cls + '">' + label + '</span></div>' +
      '<a class="short" href="' + esc(it.shortUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(it.shortUrl) + '</a>' +
      '<div class="target">目标：' + esc(it.url || '—') + '</div>' +
      '<div class="foot"><span>' + ico('clock') + esc(when(it.created)) + '</span><span>' + ico('hits') + '点击 ' + (Number(it.hits) || 0) + ' 次</span></div>' +
      '</div><div class="acts">' + db +
      '<a class="icon-btn" href="' + esc(it.shortUrl) + '" target="_blank" rel="noopener noreferrer" title="打开短链" aria-label="打开短链">' + ico('open') + '</a></div></article>';
  }).join('');
  $('list').innerHTML = appended ? $('list').innerHTML + html : html;
  $('meta').textContent = state.q
    ? '「' + LABEL[state.cat] + '」内搜索 · 共 ' + state.total + ' 条结果'
    : LABEL[state.cat] + ' · 共 ' + state.total + ' 条';
  syncMore();
  bindDouban(start);
  prefetchDouban(start);
}
function load(reset) {
  if (state.loading) return;
  state.loading = true;
  var btn = $('more');
  btn.disabled = true;
  if (!btn.hidden) btn.textContent = '读取中…';
  var offset = reset ? 0 : state.offset;
  var category = state.cat === 'all' ? '' : state.cat;
  var params = '?category=' + encodeURIComponent(category) + '&q=' + encodeURIComponent(state.q) +
    '&offset=' + offset + '&limit=' + PAGE_SIZE;
  fetch('/api/shorts' + params, { headers: { 'X-Page-Token': PAGE_TOKEN } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      state.total = Number(d.total) || 0;
      state.offset = offset + (d.items || []).length;
      render(d.items || [], !reset);
    })
    .catch(function (e) {
      if (e.message.indexOf('403') >= 0) { location.reload(); return; }
      $('meta').textContent = '读取失败：' + e.message;
    })
    .finally(function () {
      state.loading = false;
      syncMore();
    });
}
function counts() {
  Object.keys(LABEL).forEach(function (cat) {
    var c = cat === 'all' ? '' : cat;
    fetch('/api/shorts?category=' + encodeURIComponent(c) + '&limit=1', { headers: { 'X-Page-Token': PAGE_TOKEN } })
      .then(function (r) { return r.json(); })
      .then(function (d) { $('count-' + cat).textContent = Number(d.total) || 0; })
      .catch(function () {});
  });
}
$('nav').addEventListener('click', function (e) {
  var btn = e.target.closest('.nav-item');
  if (!btn) return;
  state.cat = btn.dataset.cat;
  // 搜索框有关键词时切分类：带着关键词在新分类里继续找；没关键词才是普通列表
  state.q = $('q').value.trim();
  Array.prototype.forEach.call(document.querySelectorAll('.nav-item'), function (b) { b.classList.toggle('active', b === btn); });
  $('title').textContent = state.q ? '搜索结果' : LABEL[state.cat];
  $('subtitle').textContent = state.q ? '仅在当前分类内搜索' : '按添加时间排序 · 每页 10 条';
  load(true);
});
$('more').addEventListener('click', function () { if (!this.disabled) load(false); });
var timer;
$('q').addEventListener('input', function (e) {
  clearTimeout(timer);
  timer = setTimeout(function () {
    state.q = e.target.value.trim();
    $('title').textContent = state.q ? '搜索结果' : LABEL[state.cat];
    $('subtitle').textContent = state.q ? '仅在当前分类内搜索' : '按添加时间排序 · 每页 10 条';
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

    if (url.pathname === '/favicon.svg') {
      return new Response(FAVICON_SVG, {
        headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
      });
    }
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });

    if (url.pathname === '/api/shorts' || url.pathname === '/api/douban') {
      if (!(await pageTokenValid(request.headers.get('X-Page-Token'), env))) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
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
        if (!q) return new Response(JSON.stringify({ error: '缺少片名' }), { status: 400, headers: jsonHeaders });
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
            'User-Agent': 'see-site/1.0',
          },
        });
        return new Response(await res.text(), { status: res.status, headers: jsonHeaders });
      } catch (e) {
        return new Response(JSON.stringify({ error: '上游读取失败：' + (e.message || e) }), {
          status: 502, headers: jsonHeaders,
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
