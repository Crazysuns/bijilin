import { ref } from 'vue'

export type ViewKey = 'compare' | 'library' | 'categories' | 'export' | 'ranking' | 'settings'

export const currentView = ref<ViewKey>('compare')

/** 产品库当前选中的品类，'all' 表示全部 */
export const libraryCategory = ref('all')

/** 排行榜当前页签 */
export const rankTab = ref<'phone' | 'laptop'>('phone')

export function go(v: ViewKey) {
  currentView.value = v
}

export function openLibrary(categoryId = 'all') {
  libraryCategory.value = categoryId
  currentView.value = 'library'
}

export function openRanking(tab: 'phone' | 'laptop' = 'phone') {
  rankTab.value = tab
  currentView.value = 'ranking'
}
