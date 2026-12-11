// iOS Safari 适配的几何探针（不依赖真机）
// 1) 搜索框 font-size 是否 ≥16px（低于 16px 聚焦会强制放大整页）
// 2) 底边贴边元素扫描：有没有「贴边 0px + 满宽 + 不透明背景色」的取色源
// 3) 短页面在 100vh 语义下能不能滚空气（模拟 iOS 工具栏展开时的 lvh）
// 4) theme-color 是否跟随站点主题
import { chromium } from 'playwright-core'

const BASE = process.env.SEE_URL || 'http://127.0.0.1:8796/'
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--no-sandbox', '--disable-gpu'],
})
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
const page = await ctx.newPage()
await page.goto(BASE, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1500)

console.log('==== ① 输入框 font-size ====')
const fs = await page.evaluate(() => {
  const el = document.querySelector('input[type=search]')
  const cs = getComputedStyle(el)
  return { fontSize: cs.fontSize, px: parseFloat(cs.fontSize) }
})
console.log(fs, fs.px >= 16 ? '✅ ≥16px，iOS 不会自动放大' : '❌ <16px，会被放大')

console.log('\n==== ② 底边贴边元素扫描（距底 150px 内） ====')
const edge = await page.evaluate(() => {
  const vh = innerHeight, cx = Math.round(innerWidth / 2)
  const out = []
  for (const off of [1, 25, 48, 70, 110, 150]) {
    const el = document.elementFromPoint(cx, vh - off)
    out.push('vh-' + off + ': ' + (el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className).slice(0, 45) : 'null'))
  }
  return out
})
console.log(edge.join('\n'))

console.log('\n==== ③ 贴边取色源（fixed + 满宽 + 不透明背景） ====')
const tint = await page.evaluate(() => {
  const vh = innerHeight
  const hits = []
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue
    const r = el.getBoundingClientRect()
    if (r.height <= 0 || r.width <= 0) continue
    const bottomGap = vh - (r.top + r.height)
    const topGap = r.top
    const widthRatio = r.width / innerWidth
    if (bottomGap > 3 && topGap > 3) continue
    const bg = cs.backgroundColor
    const opaque = bg && !/rgba\([^)]*,\s*0?\.\d+\)/.test(bg) && bg !== 'transparent'
    hits.push({
      tag: el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 40),
      top: Math.round(r.top), bottom: Math.round(r.top + r.height),
      w: Math.round(r.width), widthRatio: widthRatio.toFixed(2),
      bg, opaque: !!opaque,
    })
  }
  return hits
})
console.log(JSON.stringify(tint, null, 2))

console.log('\n==== ④ 短页面能否滚空气（把 lvh 掰开 84px 模拟 iOS） ====')
const scrollTest = await page.evaluate(() => {
  const s = document.createElement('style')
  s.textContent = 'html,body,#app{min-height:760px !important}'
  document.body.appendChild(s)
  const d = document.documentElement.scrollHeight - document.documentElement.clientHeight
  s.remove()
  return d
})
console.log('可滚动距离:', scrollTest, scrollTest <= 2 ? '✅ 滚不动（无纯色空气）' : '⚠️ 还能滚 ' + scrollTest + 'px')

console.log('\n==== ⑤ theme-color 是否跟随主题 ====')
const tc = await page.evaluate(() => {
  const m = document.getElementById('metaThemeColor')
  const bodyBg = getComputedStyle(document.body).backgroundColor
  return { themeColor: m?.getAttribute('content'), bodyBg, theme: document.documentElement.getAttribute('data-theme') }
})
console.log(tc)

// 切到 light 主题再测一次
await page.evaluate(() => {
  const m = document.getElementById('metaThemeColor')
  m?.setAttribute('content', '#ffffff')
})
console.log('\n==== ⑥ 切换主题后 theme-color 是否跟着变 ====')
await page.evaluate(() => {
  localStorage.setItem('see-theme', 'light')
  document.documentElement.setAttribute('data-theme', 'light')
})
await page.waitForTimeout(300)
const tc2 = await page.evaluate(() => {
  const m = document.getElementById('metaThemeColor')
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;background-color:var(--color-base-300)'
  document.body.appendChild(probe)
  const rgb = getComputedStyle(probe).backgroundColor
  probe.remove()
  return { themeColor: m?.getAttribute('content'), expectedFrom: rgb }
})
console.log(tc2)

await browser.close()
