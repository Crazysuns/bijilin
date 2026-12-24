import { ref } from 'vue'
import type { Category, Product } from '@/types'

export type ViewKey = 'compare' | 'library' | 'categories' | 'export' | 'settings'

export const currentView = ref<ViewKey>('compare')

export function go(v: ViewKey) {
  currentView.value = v
}

export interface CompareSaved {
  categoryId: string
  productIds: number[]
  annotations: Record<string, Record<string, string>>
}

const KEY = 'bijilin.compare.v1'

function load(): CompareSaved {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data = JSON.parse(raw) as CompareSaved
      return {
        categoryId: data.categoryId || '',
        productIds: Array.isArray(data.productIds) ? data.productIds : [],
        annotations: data.annotations || {}
      }
    }
  } catch (e) {
    /* 忽略损坏的本地缓存 */
  }
  return { categoryId: '', productIds: [], annotations: {} }
}

const saved = load()

export const LIMIT = 4
export const compareCategory = ref(saved.categoryId)
export const compareIds = ref<number[]>(saved.productIds)
export const compareAnnotations = ref<Record<string, Record<string, string>>>(saved.annotations)

export function persist() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        categoryId: compareCategory.value,
        productIds: compareIds.value,
        annotations: compareAnnotations.value
      })
    )
  } catch (e) {
    /* 忽略存储失败 */
  }
}

/** 直接设置产品顺序（用于对比台列拖拽） */
export function setProductOrder(ids: number[]) {
  compareIds.value = ids.slice(0, LIMIT)
  persist()
}

export function clearCompare() {
  compareIds.value = []
  compareCategory.value = ''
  compareAnnotations.value = {}
  persist()
}

/** 载入一个已保存的对比方案 */
export function loadCompare(data: CompareSaved) {
  compareCategory.value = data.categoryId || ''
  compareIds.value = Array.isArray(data.productIds) ? data.productIds.slice(0, LIMIT) : []
  compareAnnotations.value = data.annotations || {}
  persist()
}

export function removeFromCompare(id: number) {
  compareIds.value = compareIds.value.filter((x) => x !== id)
  if (compareIds.value.length === 0) compareCategory.value = ''
  persist()
}

/** 加入对比台，返回 true 表示成功 */
export function addToCompare(ids: number[], categoryId: string): { ok: boolean; msg?: string } {
  if (ids.length === 0) return { ok: false }
  if (compareIds.value.length > 0 && compareCategory.value && categoryId && compareCategory.value !== categoryId) {
    clearCompare()
  }
  if (categoryId) compareCategory.value = categoryId
  const merged = Array.from(new Set([...compareIds.value, ...ids]))
  if (merged.length > LIMIT) {
    compareIds.value = merged.slice(0, LIMIT)
    persist()
    return { ok: true, msg: `对比台最多 ${LIMIT} 款，已保留前 ${LIMIT} 款` }
  }
  compareIds.value = merged
  persist()
  return { ok: true }
}

export function setAnnotation(productId: number, fieldKey: string, text: string) {
  const key = String(productId)
  if (!compareAnnotations.value[key]) compareAnnotations.value[key] = {}
  if (text.trim()) compareAnnotations.value[key][fieldKey] = text.trim()
  else delete compareAnnotations.value[key][fieldKey]
  persist()
}

export function annotationOf(productId: number, fieldKey: string): string {
  return compareAnnotations.value[String(productId)]?.[fieldKey] || ''
}

/** 生成一句自动卖点，用于导出封面 */
export function sellingPoints(category: Category | null, products: Product[]): string[] {
  if (!category || products.length < 2) return []
  const out: string[] = []
  const flat = category.groups.flatMap((g) => g.fields)
  for (const field of flat) {
    if (!field.dir || field.type !== 'number') continue
    const values = products.map((p) => p.values[field.key])
    const nums = values.filter((v): v is number => typeof v === 'number')
    if (nums.length < 2) continue
    const max = Math.max(...nums)
    const min = Math.min(...nums)
    if (max === min) continue
    const target = field.dir === 'up' ? max : min
    const winner = products.filter((p) => p.values[field.key] === target)
    if (winner.length !== 1) continue
    const unit = field.unit || ''
    const prefix = field.dir === 'up' ? '最高' : '最低'
    out.push(`${winner[0].model} ${field.label}${prefix} · ${target}${unit}`)
    if (out.length >= 4) break
  }
  return out
}
