// 从 lucide-static 抽取指定图标的 SVG 内联内容，生成 src/lib/icons.js
// 一次性脚本：构建产物直接内联，运行时无外部请求
import fs from 'node:fs'
import path from 'node:path'

const NAMES = [
  'layers', 'clapperboard', 'tv', 'folder', 'search', 'external-link',
  'clock', 'zap', 'copy', 'sun', 'moon', 'palette', 'refresh-cw', 'check',
  'x', 'chevron-down', 'link', 'database', 'sparkles', 'wifi', 'wifi-off',
  'arrow-up-right', 'list-filter', 'circle-alert', 'loader-circle',
  'book-open', 'hard-drive', 'monitor-play', 'info', 'circle-check',
]

const SRC = path.resolve('node_modules/lucide-static/icons')
const OUT = path.resolve('src/lib/icons.js')

// 非 lucide 的图标：48×48 画布的 arcticons（豆瓣），来源 Iconify arcticons:douban
// 保留原始 48 坐标，使用时 AppIcon 传 viewBox="0 0 48 48" + stroke 加粗
const EXTRA = {
  douban:
    '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M5.45 42.86h37m-37-35.8h37"/>' +
    '<rect width="31.53" height="17.1" x="8.18" y="12.93" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" rx="2.06"/>' +
    '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="m33.37 30.03l-3.98 12.83m-13.4-7.97l2.47 7.97"/>',
}

const out = {}
const missing = []

for (const name of NAMES) {
  const file = path.join(SRC, name + '.svg')
  if (!fs.existsSync(file)) {
    missing.push(name)
    continue
  }
  let svg = fs.readFileSync(file, 'utf8')
  // 取出 <svg ...> ... </svg> 内部内容
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim()
  if (!inner) {
    missing.push(name)
    continue
  }
  out[name] = inner.replace(/\s+/g, ' ').trim()
}

if (missing.length) {
  console.error('缺少图标：', missing.join(', '))
  process.exit(1)
}

// 合并非 lucide 图标（arcticons 48 画布）
Object.assign(out, EXTRA)

const body = `// 自动生成，勿手改。来源：lucide-static (ISC) + Iconify arcticons
// ${Object.keys(out).length} 个图标，路径全部内联，运行时零外部请求
// 注意：douban 为 48×48 画布，用 <AppIcon name="douban" viewBox="0 0 48 48" stroke="2" />
export const ICONS = ${JSON.stringify(out, null, 2)}

export default ICONS
`
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, body, 'utf8')
console.log('已生成', OUT, '共', Object.keys(out).length, '个图标')
