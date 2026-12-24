import type { Category, Product } from '@/types'
import { fmtValue, isNum } from '@/utils/format'

const EMOJI: Record<string, string> = {
  phone: '📱',
  fold: '📱',
  laptop: '💻',
  tablet: '📟',
  watch: '⌚',
  earbuds: '🎧'
}

/** 规则模板生成小红书笔记文案，离线可用 */
export function buildCopy(
  category: Category | null,
  products: Product[],
  points: string[]
): string {
  if (!category || products.length < 2) return ''
  const emoji = EMOJI[category.id] || '📦'
  const names = products.map((p) => p.model)
  const lines: string[] = []

  lines.push(`${emoji} ${names.join(' vs ')}，到底怎么选？`)
  lines.push('')
  lines.push('先说结论：没有绝对的赢家，看你更在意什么。')
  lines.push('')

  if (points.length) {
    lines.push('✨ 一眼看懂差异')
    points.forEach((p) => lines.push(`· ${p}`))
    lines.push('')
  }

  const flat = category.groups.flatMap((g) => g.fields)
  const diffRows: string[] = []
  for (const field of flat) {
    if (diffRows.length >= 4) break
    const values = products.map((p) => p.values[field.key])
    const nums = values.filter(isNum)
    const filled = values.filter((v) => v !== null && v !== undefined && v !== '')
    if (filled.length < products.length) continue
    if (nums.length === products.length) {
      const max = Math.max(...nums)
      const min = Math.min(...nums)
      if (max === min) continue
    } else {
      const uniq = new Set(filled.map(String))
      if (uniq.size < 2) continue
    }
    const parts = products
      .map((p) => fmtValue(p.values[field.key], field))
      .join(' / ')
    diffRows.push(`· ${field.label}：${parts}`)
  }

  if (diffRows.length) {
    lines.push('🔍 关键参数对比')
    diffRows.forEach((r) => lines.push(r))
    lines.push('')
  }

  const recommends = products.filter((p) => p.recommend)
  if (recommends.length) {
    lines.push('🎯 适合谁')
    recommends.forEach((p) => lines.push(`· ${p.model} —— ${p.recommend}`))
    lines.push('')
  }

  lines.push(`#数码测评 #${category.name}对比 #选购指南 #比机林`)
  return lines.join('\n')
}
