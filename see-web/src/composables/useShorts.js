import { ref, computed, watch } from 'vue'

export const PAGE_SIZE = 10

export const CATS = [
  { id: 'movie', label: '电影', icon: 'clapperboard' },
  { id: 'tv', label: '电视剧', icon: 'tv' },
  { id: 'file', label: '文件', icon: 'folder' },
]

export const CAT_LABEL = { movie: '电影', tv: '电视剧', file: '文件' }

// 页面令牌由 Worker 注入
function readToken() {
  if (typeof window !== 'undefined' && window.__SEE_TOKEN__) return window.__SEE_TOKEN__
  return ''
}

export function useShorts() {
  const token = readToken()
  const items = ref([])
  const counts = ref({ movie: 0, tv: 0, file: 0 })
  const total = ref(0)
  const offset = ref(0)
  const q = ref('')
  const cat = ref('movie')
  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref('')

  const hasQuery = computed(() => q.value.trim() !== '')

  /** 当前分类的可见条目（左侧分类只做本地筛选，切菜单零请求） */
  const rows = computed(() => items.value.filter((it) => it.category === cat.value))

  /** 当前分类已加载数 < 该分类总数时才显示「加载更多」 */
  const canLoadMore = computed(() => {
    const catTotal = counts.value[cat.value] || 0
    return offset.value < total.value && rows.value.length < catTotal
  })

  const title = computed(() => (hasQuery.value ? '搜索结果' : CAT_LABEL[cat.value] || '全部'))

  async function fetchPage(reset) {
    const params =
      '?category=&q=' +
      encodeURIComponent(q.value.trim()) +
      '&offset=' +
      (reset ? 0 : offset.value) +
      '&limit=' +
      PAGE_SIZE
    const res = await fetch('/api/shorts' + params, {
      headers: { 'X-Page-Token': token },
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return res.json()
  }

  async function load(reset) {
    if (loading.value || loadingMore.value) return
    if (reset) {
      loading.value = true
    } else {
      loadingMore.value = true
    }
    error.value = ''
    try {
      const data = await fetchPage(reset)
      total.value = Number(data.total) || 0
      counts.value = data.categoryCounts || { movie: 0, tv: 0, file: 0 }
      const list = data.items || []
      items.value = reset ? list.slice() : items.value.concat(list)
      offset.value = (reset ? 0 : offset.value) + list.length
    } catch (e) {
      // 令牌过期（1 小时）→ 刷新页面重新拿
      if (/403/.test(e.message)) {
        location.reload()
        return
      }
      error.value = '读取失败：' + (e.message || e)
    } finally {
      loading.value = false
      loadingMore.value = false
    }
  }

  // 搜索防抖
  let timer = null
  watch(q, () => {
    clearTimeout(timer)
    timer = setTimeout(() => load(true), 260)
  })

  function setCat(id) {
    cat.value = id
  }

  return {
    items, counts, total, offset, q, cat, loading, loadingMore, error,
    rows, hasQuery, canLoadMore, title,
    load, setCat, token,
  }
}
