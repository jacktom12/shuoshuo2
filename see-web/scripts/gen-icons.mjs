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

const body = `// 自动生成，勿手改。来源：lucide-static (ISC License)
// ${Object.keys(out).length} 个图标，路径全部内联，运行时零外部请求
export const ICONS = ${JSON.stringify(out, null, 2)}

export default ICONS
`
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, body, 'utf8')
console.log('已生成', OUT, '共', Object.keys(out).length, '个图标')
