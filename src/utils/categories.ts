/** 产品库/模板的统一展示顺序 */
export const CATEGORY_ORDER = ['phone', 'laptop', 'tablet', 'fold', 'watch', 'earbuds']

export function sortCategories<T extends { id: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a.id)
    const ib = CATEGORY_ORDER.indexOf(b.id)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
}

/** 品类占位图标：没有产品图片时显示 */
export function categoryIcon(categoryId: string): string {
  switch (categoryId) {
    case 'phone': return '📱'
    case 'fold': return '📲'
    case 'tablet': return '📱'
    case 'laptop': return '💻'
    case 'watch': return '⌚'
    case 'earbuds': return '🎧'
    default: return '□'
  }
}

/**
 * 图片 URL 协议白名单校验。
 * 只允许 http / https / data:image: 开头的安全协议，防止 javascript: / file: 等恶意注入。
 */
export function safeImageUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  // 只放行 http / https / data:image / blob: / // 相对协议
  if (/^(https?:|data:image:|blob:)/i.test(trimmed) || trimmed.startsWith('//')) {
    return trimmed
  }
  return undefined
}

/** 品牌主色（用于渐变占位图） */
const BRAND_COLORS: Record<string, [string, string]> = {
  Apple: ['#555555', '#222222'],
  华为: ['#cf0a2c', '#8b0a20'],
  小米: ['#ff6700', '#e04e00'],
  Samsung: ['#1428a0', '#0a1a66'],
  Sony: ['#000000', '#333333'],
  荣耀: ['#000000', '#0057ff'],
  OPPO: ['#16d07a', '#009955'],
  一加: ['#fb923c', '#ea580c'],
  vivo: ['#0082fc', '#0057d9'],
  联想: ['#e22033', '#a01523']
}

/** 品类背景色 */
const CAT_BG: Record<string, string> = {
  phone: '#f2f4f8',
  fold: '#eef1f8',
  laptop: '#f3f4f6',
  tablet: '#f4f3f7',
  watch: '#f2f5f5',
  earbuds: '#f4f5f2'
}

/**
 * 生成产品占位图（SVG data URL）。
 * 品牌色渐变背景 + 品类 emoji + 品牌首字母。
 * 完全离线、不依赖任何外部图片服务。
 */
export function placeholderImage(brand: string, categoryId: string, model?: string): string {
  const colors = BRAND_COLORS[brand] || ['#6b7280', '#374151']
  const bg = CAT_BG[categoryId] || '#f2f4f8'
  const emoji = categoryIcon(categoryId)
  const letter = (brand || '?').trim().charAt(0).toUpperCase()
  const modelText = (model || '').slice(0, 12)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${colors[0]}" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="${colors[1]}" stop-opacity="0.22"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" rx="18" fill="${bg}"/>
    <rect width="200" height="200" rx="18" fill="url(#g)"/>
    <text x="100" y="92" font-size="64" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <text x="100" y="140" font-size="28" font-family="-apple-system,Segoe UI,sans-serif" font-weight="700" fill="${colors[0]}" text-anchor="middle">${letter}</text>
    ${modelText ? `<text x="100" y="168" font-size="10" font-family="-apple-system,Segoe UI,sans-serif" fill="#9ca3af" text-anchor="middle">${modelText}</text>` : ''}
  </svg>`

  // data:image/svg+xml;utf8 — 对中文友好，不用 base64
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
