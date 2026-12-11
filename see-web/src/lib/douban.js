// 豆瓣直达：沿用首页「看过/想看」的同款思路
// 名称常带「1080P内封字幕全6集 电视剧」这类后缀，豆瓣只认第一个空格前的正经片名

const CACHE_KEY = 'see-douban-ids'

let cache = {}
let missed = {}
try {
  cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}
} catch (e) {
  cache = {}
}

function isMobile() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  )
}

/** 取第一个空格前的正经片名 */
export function dbTitle(item) {
  return String((item && item.name) || '')
    .trim()
    .replace('　', ' ')
    .split(' ')[0]
}

/** 缓存 key：片名 + 年份 */
export function dbKey(item) {
  const name = dbTitle(item)
  const year = (name.match(/(19|20)[0-9]{2}/) || [''])[0]
  return name + '|' + year
}

/** 移动端换成豆瓣 App 的 Universal Link */
export function dbLaunch(url) {
  if (!isMobile()) return url
  const s = String(url || '')
  const marker = 'movie.douban.com/subject/'
  const i = s.indexOf(marker)
  if (i < 0) return url
  const id = (s.slice(i + marker.length).match(/^[0-9]+/) || [''])[0]
  return id ? `https://www.douban.com/doubanapp/dispatch?uri=/movie/${id}/` : url
}

/** 已知缓存则直接给出 subject 地址 */
export function dbResolved(item) {
  const id = cache[dbKey(item)]
  return id ? dbLaunch(`https://movie.douban.com/subject/${id}/`) : null
}

/** 没解析出来时的兜底：豆瓣搜索页 */
export function dbFallback(item) {
  return (
    'https://search.douban.com/movie/subject_search?search_text=' +
    encodeURIComponent(dbTitle(item))
  )
}

/** 查一次豆瓣，命中就写缓存 */
export async function dbResolve(item, token) {
  const direct = dbResolved(item)
  if (direct) return direct
  if (missed[dbKey(item)]) return dbFallback(item)
  try {
    const title = dbTitle(item)
    const year = (title.match(/(19|20)[0-9]{2}/) || [''])[0]
    const params = `?q=${encodeURIComponent(title)}&year=${encodeURIComponent(year)}`
    const res = await fetch('/api/douban' + params, {
      headers: { 'X-Page-Token': token },
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = await res.json()
    if (data && data.precise && data.id) {
      cache[dbKey(item)] = String(data.id)
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
      } catch (e) {
        /* 隐私模式下写不进去，忽略 */
      }
      return dbLaunch(`https://movie.douban.com/subject/${data.id}/`)
    }
    missed[dbKey(item)] = 1
    return (data && data.url) || dbFallback(item)
  } catch (e) {
    return dbFallback(item)
  }
}

/** 打开时的过渡页，等解析结果回来再跳转 */
function loadingBlobUrl(item) {
  const esc = (s) =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    )
  const html =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>正在打开豆瓣…</title><style>' +
    '*{box-sizing:border-box}html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 38%,rgba(69,201,94,.12),#0b0d13 70%);color:#e8ecf6;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}' +
    '.wrap{text-align:center;padding:24px;max-width:90vw}.loader{position:relative;width:64px;height:64px;margin:0 auto 20px}.ring{position:absolute;inset:0;border:3px solid rgba(255,255,255,.13);border-top-color:#45c95e;border-radius:50%;animation:spin .8s linear infinite}.mark{position:absolute;inset:0;display:grid;place-items:center;font-size:22px;font-weight:600;color:#45c95e}@keyframes spin{to{transform:rotate(360deg)}}' +
    '.title{font-size:15px;line-height:1.5;word-break:break-all}.hint{margin-top:10px;font-size:12px;color:#8b93a7}</style></head><body><div class="wrap">' +
    '<div class="loader"><div class="ring"></div><span class="mark">豆</span></div>' +
    '<div class="title">' + esc((item && item.name) || '') + '</div>' +
    '<div class="hint">' + (isMobile() ? '正在打开豆瓣 App…' : '正在打开豆瓣…') + '</div>' +
    '</div></body></html>'
  return URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
}

/** 点击：先开过渡页，解析完再跳过去 */
export function dbOpen(item, token) {
  const direct = dbResolved(item)
  if (direct) {
    window.open(direct, '_blank', 'noopener')
    return
  }
  let win = null
  let blob = null
  try {
    blob = loadingBlobUrl(item)
    win = window.open(blob, '_blank')
    if (blob) setTimeout(() => URL.revokeObjectURL(blob), 60000)
  } catch (e) {
    /* 弹窗被拦，落到下面的 open */
  }
  dbResolve(item, token).then((url) => {
    if (win) {
      try {
        win.location.href = url
        return
      } catch (e) {
        /* 跨域限制，落到下面 */
      }
    }
    window.open(url, '_blank', 'noopener')
  })
}
