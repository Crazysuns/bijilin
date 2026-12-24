import type { Product, TechItem } from '@/types'

const BASE = 'https://gettechapi.github.io/TechAPI/v1'

export const RESOURCE_BY_CATEGORY: Record<string, string | null> = {
  phone: 'smartphones',
  fold: 'smartphones',
  tablet: 'tablets',
  laptop: 'laptops',
  watch: 'watches',
  earbuds: null
}

interface IndexCache {
  [resource: string]: TechItem[]
}

const indexCache: IndexCache = {}
const detailCache = new Map<string, any>()

export function resolveResource(categoryId: string): string | null {
  return RESOURCE_BY_CATEGORY[categoryId] ?? null
}

export async function loadIndex(resource: string): Promise<TechItem[]> {
  if (indexCache[resource]) return indexCache[resource]
  const res = await fetch(`${BASE}/${resource}/index.json`)
  if (!res.ok) throw new Error('数据源返回 ' + res.status)
  const data = await res.json()
  const list: TechItem[] = Array.isArray(data) ? data : data.results || []
  indexCache[resource] = list
  return list
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, ' ')
}

/**
 * 在 9 万条索引里做本地搜索：全词命中 + 去重 + 排序。
 * 优先 slug 精确匹配，其次名称更短（通常是主型号而非地区变体）。
 */
export function searchIndex(list: TechItem[], query: string, limit = 30): TechItem[] {
  const q = normalize(query).trim()
  if (!q) return []
  const tokens = q.split(/\s+/).filter(Boolean)
  const exactSlug = q.replace(/\s+/g, '-')

  const hits: TechItem[] = []
  for (const item of list) {
    const name = normalize(item.name)
    if (!tokens.every((t) => name.includes(t))) continue
    hits.push(item)
  }

  hits.sort((a, b) => {
    const aExact = a.slug === exactSlug ? 0 : 1
    const bExact = b.slug === exactSlug ? 0 : 1
    if (aExact !== bExact) return aExact - bExact
    if (a.name.length !== b.name.length) return a.name.length - b.name.length
    return a.slug.length - b.slug.length
  })

  const seen = new Set<string>()
  const out: TechItem[] = []
  for (const item of hits) {
    const key = normalize(item.name)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
    if (out.length >= limit) break
  }
  return out
}

export async function fetchDevice(resource: string, slug: string): Promise<any> {
  const key = `${resource}/${slug}`
  if (detailCache.has(key)) return detailCache.get(key)
  const res = await fetch(`${BASE}/${resource}/${slug}/index.json`)
  if (!res.ok) throw new Error('获取详情失败 ' + res.status)
  const data = await res.json()
  detailCache.set(key, data)
  return data
}

const num = (v: any): number | null => {
  const n = typeof v === 'number' ? v : parseFloat(v)
  return Number.isFinite(n) ? n : null
}

/** 把 TechAPI 的原始结构映射成比机林的 values（按品类字段 key） */
export function mapToValues(categoryId: string, d: any): Record<string, number | string | null> {
  if (categoryId === 'phone' || categoryId === 'fold') {
    const cams: any[] = Array.isArray(d.cameras) ? d.cameras : []
    const cam = (type: string) => cams.find((c) => c.type === type)
    const main = cam('main')
    const ultra = cam('ultrawide')
    const tele = cams.find((c) => c.type === 'telephoto')
    const selfie = cam('selfie')
    const display = d.display || {}
    const soc = d.soc || {}
    const conn = d.connectivity || {}
    const dim = d.dimensions || {}
    const values: Record<string, number | string | null> = {
      'screen.size': num(display.size_inch),
      'screen.resolution': display.resolution ?? null,
      'screen.ppi': num(display.ppi),
      'screen.refresh': num(display.refresh_hz),
      'screen.brightness': num(display.brightness_nits),
      'screen.panel': display.type ?? null,
      'perf.soc': soc.name ?? null,
      'perf.process': num(soc.process_nm),
      'perf.ram': num(d.ram_gb),
      'perf.storage': Array.isArray(d.storage_options_gb) && d.storage_options_gb.length
        ? Math.max(...d.storage_options_gb.map((x: any) => num(x) ?? 0))
        : null,
      'perf.gpu': soc.gpu_name ?? null,
      'camera.main': num(main?.mp),
      'camera.aperture': main?.aperture ? 'f/' + main.aperture : null,
      'camera.sensor': main?.sensor ?? null,
      'camera.ultrawide': num(ultra?.mp),
      'camera.telephoto': num(tele?.mp),
      'camera.zoom': num(tele?.optical_zoom),
      'camera.front': num(selfie?.mp),
      'battery.capacity': num(d.battery_mah),
      'battery.wired': num(d.charging_wired_w),
      'battery.wireless': num(d.charging_wireless_w),
      'body.thickness': num(dim.depth_mm),
      'body.weight': num(d.weight_g),
      'other.ip': d.ip_rating ?? null,
      'other.os': d.os ? `${d.os}${d.os_version ? ' ' + d.os_version : ''}` : null,
      'other.wifi': conn.wifi ?? null,
      'other.bluetooth': conn.bluetooth ?? null,
      'other.nfc': conn.nfc === true ? '支持' : conn.nfc === false ? '不支持' : null,
      'other.usb': conn.usb ?? null
    }
    if (categoryId === 'fold') {
      values['fold.innerSize'] = num(display.size_inch)
      values['fold.innerRefresh'] = num(display.refresh_hz)
    }
    return values
  }

  if (categoryId === 'laptop') {
    const display = d.display || {}
    return {
      'cpu.model': d.cpu?.name ?? null,
      'cpu.cores': num(d.cpu?.cores),
      'cpu.threads': num(d.cpu?.threads),
      'cpu.process': num(d.cpu?.process_nm),
      'gpu.model': d.gpu?.name ?? null,
      'gpu.vram': num(d.gpu?.vram_gb),
      'mem.ram': num(d.ram_gb),
      'store.capacity': Array.isArray(d.storage_options_gb) ? Math.max(...d.storage_options_gb) : null,
      'screen.size': num(display.size_inch),
      'screen.resolution': display.resolution ?? null,
      'screen.refresh': num(display.refresh_hz),
      'screen.brightness': num(display.brightness_nits),
      'body.weight': num(d.weight_g) ? (num(d.weight_g) as number) / 1000 : null,
      'other.os': d.os ?? null
    }
  }

  if (categoryId === 'tablet' || categoryId === 'watch') {
    const display = d.display || {}
    return {
      'screen.size': num(display.size_inch),
      'screen.resolution': display.resolution ?? null,
      'screen.ppi': num(display.ppi),
      'screen.refresh': num(display.refresh_hz),
      'screen.brightness': num(display.brightness_nits),
      'perf.soc': d.soc?.name ?? null,
      'perf.ram': num(d.ram_gb),
      'perf.storage': Array.isArray(d.storage_options_gb) ? Math.max(...d.storage_options_gb) : null,
      'battery.capacity': num(d.battery_mah),
      'body.weight': num(d.weight_g)
    }
  }

  return {}
}

/** 清理机型名：折叠重复品牌、去掉型号代码与地区/存储后缀 */
export function prettyDeviceName(raw: string, brand: string): string {
  let n = String(raw || '').trim()
  const b = (brand || '').trim()
  if (b) {
    const esc = b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // 去掉开头的品牌名（可能重复多次），品牌单独展示
    n = n.replace(new RegExp(`^(?:${esc}\\s+)+`, 'i'), '')
  }
  n = n.replace(/\b(A\d{4}|SM-[A-Z]\d{3,4}[A-Z0-9-]*|V\d{4}[A-Z]*|RMX\d{4}|CPH\d{4})\b/gi, ' ')
  n = n.replace(
    /\b(dual sim|single sim|td-lte|fdd-lte|lte|5g|4g|3g|nfc|global|international|emea|usa|china|india|korea|japan|version|edition|td|gsm|cdma)\b/gi,
    ' '
  )
  n = n.replace(/\b\d+\s*(gb|tb)\b/gi, ' ')
  n = n.replace(/[（(]\s*[）)]/g, ' ')
  n = n.replace(/\s+/g, ' ').trim()
  return n || String(raw)
}

export function mapToProduct(categoryId: string, d: any): Product {
  const gallery: string[] = Array.isArray(d.images) ? d.images.filter((x: any) => typeof x === 'string') : []
  const brandName = d.brand?.name || '未知品牌'
  return {
    categoryId,
    brand: brandName,
    model: prettyDeviceName(d.name || '未命名', brandName),
    price: num(d.msrp_usd),
    releaseDate: d.release_date || '',
    image: d.image_url || gallery[0] || undefined,
    values: mapToValues(categoryId, d),
    source: 'TechAPI',
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}
