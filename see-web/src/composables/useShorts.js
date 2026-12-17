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

/**
 * 列表按分类走服务端分页：
 * 上游 /api/public-shorts 支持 category 过滤，所以切分类就是「按这个分类拉第一页」，
 * 不再是「先拉 10 条混合数据再本地过滤」——那样切到电视剧时本地可能一条都没有，
 * 就会出现「分类里有 3 条，面板却显示暂无短链，点一次加载更多才出来」。
 */
export function useShorts() {
  const token = readToken()

  const cat = ref('movie')
  const q = ref('')

  const items = ref([])
  const counts = ref({ movie: 0, tv: 0, file: 0 })
  const total = ref(0) // 当前分类（或当前搜索词）命中的总数
  const offset = ref(0)

  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref('')

  const hasQuery = computed(() => q.value.trim() !== '')
  const rows = computed(() => items.value)
  /** 还有没拉的条目才显示「加载更多」 */
  const canLoadMore = computed(() => offset.value < total.value)
  const title = computed(() => (hasQuery.value ? '搜索结果' : CAT_LABEL[cat.value] || '全部'))

  // 防止快速切分类时旧请求后到把新分类的数据覆盖掉
  let seq = 0

  async function fetchPage(id, reset) {
    const params = new URLSearchParams({
      category: id,
      q: q.value.trim(),
      offset: String(reset ? 0 : offset.value),
      limit: String(PAGE_SIZE),
    })
    const res = await fetch('/api/shorts?' + params.toString(), {
      headers: { 'X-Page-Token': token },
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return res.json()
  }

  async function load(reset) {
    // 首屏/切分类的 reset 允许抢占（旧请求靠 seq 丢弃），只拦「加载更多」的重复点击
    if (!reset && (loading.value || loadingMore.value)) return
    const id = cat.value
    const mine = ++seq
    if (reset) loading.value = true
    else loadingMore.value = true
    error.value = ''
    try {
      const data = await fetchPage(id, reset)
      if (mine !== seq || id !== cat.value) return // 已经切到别的分类，丢弃这次结果
      total.value = Number(data.total) || 0
      counts.value = data.categoryCounts || counts.value
      const list = data.items || []
      items.value = reset ? list.slice() : items.value.concat(list)
      offset.value = (reset ? 0 : offset.value) + list.length
    } catch (e) {
      // 令牌过期（1 小时）→ 刷新页面重新拿
      if (/403/.test(e.message)) {
        location.reload()
        return
      }
      if (mine === seq) error.value = '读取失败：' + (e.message || e)
    } finally {
      if (mine === seq) {
        loading.value = false
        loadingMore.value = false
      }
    }
  }

  /** 切分类：清空当前列表，立刻按新分类拉第一页 */
  function setCat(id) {
    if (id === cat.value) return
    cat.value = id
    items.value = []
    offset.value = 0
    total.value = 0
    error.value = ''
    load(true)
  }

  // 搜索防抖：换关键词就重拉当前分类的第一页
  let timer = null
  watch(q, () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      items.value = []
      offset.value = 0
      total.value = 0
      load(true)
    }, 260)
  })

  return {
    items, counts, total, offset, q, cat, loading, loadingMore, error,
    rows, hasQuery, canLoadMore, title,
    load, setCat, token,
  }
}
