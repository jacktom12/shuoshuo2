// 本地 UI 验证截图：连系统 Chrome 打开 dev 服务，截取桌面/移动视图
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.SEE_URL || 'http://127.0.0.1:8796/'
const OUT = 'C:/Users/Administrator/Desktop/shuoshuo2/.workbuddy/previews'

fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-gpu'],
})

const errors = []
const shot = async (page, name) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false })
  console.log('截图:', name)
}

// ---- 桌面 ----
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } })
const page = await ctx.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('[console] ' + m.text())
})
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message))

const trigger = page.locator('button[aria-label="切换主题"]').first()
const themeBtn = (name) => page.locator(`button:has-text("${name}")`).first()
const pickTheme = async (name) => {
  // 面板已展开就别再点触发器，否则会把它关掉
  if (!(await themeBtn(name).isVisible())) {
    await trigger.click()
    await page.waitForTimeout(250)
  }
  await themeBtn(name).click()
  await page.waitForTimeout(400)
}

await page.goto(BASE, { waitUntil: 'domcontentloaded' })
// 首屏骨架
await shot(page, 'see-01-skeleton')
await page.waitForTimeout(1200)
await shot(page, 'see-02-list')

// 主题切换
await trigger.click()
await page.waitForTimeout(350)
await shot(page, 'see-03-theme-menu')
await pickTheme('Cupcake 草莓')
await shot(page, 'see-04-theme-cupcake')
await pickTheme('Light 明亮')
await shot(page, 'see-05-theme-light')
await pickTheme('SEE 原色')

// 搜索
await page.fill('input[type=search]', '黑箱')
await page.waitForTimeout(1400)
await shot(page, 'see-06-search')

// 分类切换
await page.fill('input[type=search]', '')
await page.waitForTimeout(900)
await page.locator('nav button:has-text("电视剧")').first().click()
await page.waitForTimeout(600)
await shot(page, 'see-07-tv')

// 移动端
const mctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
const mp = await mctx.newPage()
mp.on('pageerror', (e) => errors.push('[mobile pageerror] ' + e.message))
await mp.goto(BASE, { waitUntil: 'domcontentloaded' })
await mp.waitForTimeout(1500)
await mp.screenshot({ path: `${OUT}/see-08-mobile.png` })
console.log('截图: see-08-mobile')

// 移动端抽屉
await mp.locator('button[aria-label="打开菜单"]').first().click()
await mp.waitForTimeout(500)
await mp.screenshot({ path: `${OUT}/see-09-mobile-drawer.png` })
console.log('截图: see-09-mobile-drawer')

await browser.close()

console.log('\n==== 页面错误 ====')
console.log(errors.length ? errors.join('\n') : '无')
