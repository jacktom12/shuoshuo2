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
  if (!(await themeBtn(name).isVisible())) {
    await trigger.click()
    await page.waitForTimeout(250)
  }
  await themeBtn(name).click()
  await page.waitForTimeout(400)
}

await page.goto(BASE, { waitUntil: 'domcontentloaded' })
await shot(page, 'see-01-skeleton')
await page.waitForTimeout(1300)
await shot(page, 'see-02-list')

// 菜单项与徽章
const menuInfo = await page.evaluate(() =>
  [...document.querySelectorAll('.see-menu > li > button')].map((b) => ({
    text: b.innerText.replace(/\s+/g, ' ').trim(),
    active: b.classList.contains('menu-active'),
    badge: b.querySelector('.badge')?.textContent.trim() || null,
  }))
)
console.log('菜单项:', JSON.stringify(menuInfo))

// 主题切换
await trigger.click()
await page.waitForTimeout(350)
await shot(page, 'see-03-theme-menu')
await pickTheme('Cupcake 草莓')
await shot(page, 'see-04-theme-cupcake')
await pickTheme('Light 明亮')
await shot(page, 'see-05-theme-light')
await pickTheme('SEE 原色')

// 搜索：徽章应变成筛选后的命中数
await page.fill('input[type=search]', '黑箱')
await page.waitForTimeout(1500)
await shot(page, 'see-06-search')
const searchMenu = await page.evaluate(() =>
  [...document.querySelectorAll('.see-menu > li > button')].map((b) =>
    b.innerText.replace(/\s+/g, ' ').trim()
  )
)
console.log('搜索后菜单:', JSON.stringify(searchMenu))

// 切分类
await page.fill('input[type=search]', '')
await page.waitForTimeout(1000)
await page.locator('.see-menu > li > button:has-text("电视剧")').first().click()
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

await mp.locator('button[aria-label="打开菜单"]').first().click()
await mp.waitForTimeout(500)
await mp.screenshot({ path: `${OUT}/see-09-mobile-drawer.png` })
console.log('截图: see-09-mobile-drawer')

await browser.close()

console.log('\n==== 页面错误 ====')
console.log(errors.length ? errors.join('\n') : '无')
