import type { FieldDef, ParamValue } from '@/types'

export function fmtNumber(n: number): string {
  if (!Number.isFinite(n)) return '—'
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)
}

export function fmtValue(value: ParamValue, field: FieldDef): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number') {
    return fmtNumber(value) + (field.unit || '')
  }
  return String(value)
}

export function fmtPrice(price?: number | null): string {
  if (price === null || price === undefined) return '—'
  return '¥' + price.toLocaleString('zh-CN')
}

export function isNum(v: ParamValue): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

/** 计算某行最优值的下标；无法比较时返回 -1 */
export function bestIndexOf(values: ParamValue[], field: FieldDef): number {
  if (!field.dir) return -1
  const nums = values.map((v) => (isNum(v) ? v : null))
  const present = nums.filter((v): v is number => v !== null)
  if (present.length < 2) return -1
  const max = Math.max(...present)
  const min = Math.min(...present)
  if (max === min) return -1
  const target = field.dir === 'up' ? max : min
  const idx = nums.findIndex((v) => v === target)
  return idx
}
