import { ref, onMounted, watch } from 'vue'

const KEY = 'see-theme'

// daisyUI 内置主题 + 本站自定义的 see
export const THEMES = [
  { id: 'see', name: 'SEE 原色', swatch: ['#121620', '#5b7cfa', '#9b6df7'] },
  { id: 'dim', name: 'Dim 暗夜', swatch: ['#1c2029', '#9b9cf9', '#c3e88d'] },
  { id: 'light', name: 'Light 明亮', swatch: ['#ffffff', '#570df8', '#4b72cf'] },
  { id: 'dark', name: 'Dark 经典', swatch: ['#1d232a', '#00b3ff', '#a475f9'] },
  { id: 'cupcake', name: 'Cupcake 草莓', swatch: ['#f3e9f4', '#65a3d3', '#d6409f'] },
  { id: 'synthwave', name: 'Synthwave 合成波', swatch: ['#2b213a', '#e2e9ec', '#e5289e'] },
  { id: 'dracula', name: 'Dracula 血族', swatch: ['#282a36', '#bd93f9', '#ff79c6'] },
  { id: 'nord', name: 'Nord 北欧', swatch: ['#2e3440', '#88c0d0', '#a3be8c'] },
  { id: 'sunset', name: 'Sunset 日落', swatch: ['#2a1e2d', '#ff7b72', '#ffb86c'] },
  { id: 'emerald', name: 'Emerald 祖母绿', swatch: ['#1a2224', '#55d187', '#3ab8d1'] },
  { id: 'forest', name: 'Forest 森林', swatch: ['#1f2d25', '#8bd450', '#66c2d7'] },
  { id: 'business', name: 'Business 商务', swatch: ['#1b2229', '#5e81ac', '#e0a458'] },
  { id: 'winter', name: 'Winter 寒冬', swatch: ['#eef6f6', '#5e81ac', '#8dd6e0'] },
  { id: 'coffee', name: 'Coffee 咖啡', swatch: ['#2f201c', '#dd9678', '#b58a5e'] },
  { id: 'night', name: 'Night 午夜', swatch: ['#1a1a27', '#a48ee4', '#3d8bfd'] },
  { id: 'luxury', name: 'Luxury 奢华', swatch: ['#16161d', '#a1a1a1', '#c2a880'] },
  { id: 'retro', name: 'Retro 复古', swatch: ['#252131', '#ef7f7f', '#f2d1a4'] },
  { id: 'pastel', name: 'Pastel 柔和', swatch: ['#faf7f3', '#8b5cf6', '#f0abfc'] },
  { id: 'halloween', name: 'Halloween 万圣', swatch: ['#1b1b23', '#ff8b39', '#f26430'] },
  { id: 'cyberpunk', name: 'Cyberpunk 赛博', swatch: ['#141425', '#fb0092', '#00e8ff'] },
  { id: 'abyss', name: 'Abyss 深渊', swatch: ['#0b1016', '#2c7be5', '#7d5fff'] },
  { id: 'silk', name: 'Silk 丝绸', swatch: ['#12171d', '#f4c2c2', '#93a5cf'] },
  { id: 'caramellatte', name: 'Caramel 焦糖', swatch: ['#f7f0e2', '#b97a56', '#8d6b4f'] },
  { id: 'autumn', name: 'Autumn 秋天', swatch: ['#2a1c14', '#d97757', '#b4a26a'] },
  { id: 'lemonade', name: 'Lemonade 柠檬', swatch: ['#f5f9f0', '#8fc93a', '#d4748a'] },
  { id: 'aqua', name: 'Aqua 水蓝', swatch: ['#0f2027', '#36a5cf', '#4fd1c5'] },
  { id: 'garden', name: 'Garden 花园', swatch: ['#171c26', '#a3c765', '#ebc88f'] },
  { id: 'fantasy', name: 'Fantasy 幻境', swatch: ['#1f1f2e', '#c084fc', '#f9a8d4'] },
  { id: 'lofi', name: 'LoFi 低保真', swatch: ['#f2f2f2', '#4f46e5', '#a3a3a3'] },
  { id: 'wireframe', name: 'Wireframe 线框', swatch: ['#ffffff', '#000000', '#000000'] },
  { id: 'cmyk', name: 'CMYK 印刷', swatch: ['#e5e5e5', '#0f4c75', '#e91e63'] },
  { id: 'acid', name: 'Acid 酸性', swatch: ['#181818', '#ff7b00', '#c7ff00'] },
  { id: 'black', name: 'Black 极简', swatch: ['#000000', '#ffffff', '#888888'] },
  { id: 'valentine', name: 'Valentine 情人', swatch: ['#f2e4e8', '#d34c73', '#7a1f57'] },
  { id: 'corporate', name: 'Corporate 商务蓝', swatch: ['#1e293b', '#4b6bfb', '#3ba55d'] },
]

const current = ref('see')

function apply(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  syncThemeColor()
}

/**
 * iOS 状态栏/地址栏配色：theme-color 跟随站点主题走（不是系统深浅色）。
 * 站点主题由 localStorage 控制，可能跟系统深浅相反，所以不能写死两条
 * prefers-color-scheme 的 meta，否则会出现「系统浅色 + 站点深色」时顶栏发白。
 *
 * daisyUI 主题用 oklch() 定义，getComputedStyle 返回的是 oklch(...) 而不是 rgb(...)，
 * 所以走 canvas 换算成真实 RGB（对所有颜色格式都成立）。
 */
function syncThemeColor() {
  const meta = document.getElementById('metaThemeColor')
  if (!meta) return
  try {
    const probe = document.createElement('div')
    probe.style.cssText =
      'position:fixed;left:0;top:0;width:1px;height:1px;pointer-events:none;visibility:hidden;background-color:var(--color-base-300)'
    document.body.appendChild(probe)
    const css = getComputedStyle(probe).backgroundColor
    probe.remove()

    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    const hex =
      '#' +
      [d[0], d[1], d[2]]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
    meta.setAttribute('content', hex)
  } catch (e) {
    /* 读不到就保持原值 */
  }
}

export function useTheme() {
  onMounted(() => {
    let saved = null
    try {
      saved = localStorage.getItem(KEY)
    } catch (e) {
      saved = null
    }
    const valid = THEMES.some((t) => t.id === saved)
    current.value = valid ? saved : 'see'
    apply(current.value)
  })

  watch(current, (v) => {
    try {
      localStorage.setItem(KEY, v)
    } catch (e) {
      /* ignore */
    }
    apply(v)
  })

  return { current, themes: THEMES }
}
