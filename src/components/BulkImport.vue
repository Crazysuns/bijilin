<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { db } from '@/db'
import type { TechItem } from '@/types'
import { fetchDevice, loadIndex, mapToProduct, prettyDeviceName } from '@/db/techapi'
import { toast } from '@/utils/toast'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'done', count: number): void
}>()

interface BrandRule {
  id: string
  name: string
  re: RegExp
  slugRe: RegExp
}

const BRANDS: BrandRule[] = [
  { id: 'apple', name: 'Apple', re: /\biphone\b/i, slugRe: /(^|-)apple(-|$)|-iphone(-|$)/ },
  { id: 'samsung', name: '三星', re: /\bgalaxy\b|\bsamsung\b/i, slugRe: /samsung|galaxy/ },
  { id: 'huawei', name: '华为', re: /\bhuawei\b|\bmate\b|\bpura\b|\bnova\b/i, slugRe: /huawei|(^|-)(mate|pura|nova)(-|$)/ },
  { id: 'xiaomi', name: '小米', re: /\bxiaomi\b|\bredmi\b|\bpoco\b/i, slugRe: /xiaomi|redmi|poco/ },
  { id: 'oppo', name: 'OPPO', re: /\boppo\b|\bfind x\b|\breno\b/i, slugRe: /oppo|(^|-)(find-x|reno)(-|$)/ },
  { id: 'vivo', name: 'vivo', re: /\bvivo\b|\biqoo\b/i, slugRe: /vivo|iqoo/ },
  { id: 'oneplus', name: '一加', re: /\boneplus\b/i, slugRe: /oneplus/ },
  { id: 'honor', name: '荣耀', re: /\bhonor\b/i, slugRe: /honor/ },
  { id: 'google', name: 'Google', re: /\bpixel\b/i, slugRe: /google|pixel/ }
]

/** 每个品牌最多取多少个主型号去查详情 */
const PER_BRAND = 24
const CURRENT_YEAR = new Date().getFullYear()
const CUTOFF_YEAR = CURRENT_YEAR - 2

interface CandItem {
  slug: string
  brandId: string
  brand: string
  name: string
  year: number | null
}

const selectedBrands = ref<string[]>([
  'apple',
  'samsung',
  'huawei',
  'xiaomi',
  'oppo',
  'vivo',
  'oneplus'
])
const onlyRecent = ref(true)
const scanning = ref(false)
const scanned = ref(false)
const importing = ref(false)
const indexSize = ref(0)
const scannedItems = ref<CandItem[]>([])
const picked = ref<string[]>([])
const progress = ref(0)
const total = ref(0)
const importedCount = ref(0)
const detailProgress = ref(0)
const detailTotal = ref(0)

const detailMap = new Map<string, any>()

watch(
  () => props.open,
  (v) => {
    if (v) {
      scanned.value = false
      scannedItems.value = []
      picked.value = []
      progress.value = 0
      importedCount.value = 0
      detailProgress.value = 0
      detailTotal.value = 0
    }
  }
)

const NOISE_TOKEN =
  /^(a\d{3,4}|sm-[a-z0-9-]+|v\d{3,4}[a-z]*|rmx\d{3,4}|cph\d{3,4}|\d+(gb|tb)|dual|single|sim|td|lte|fdd|5g|4g|3g|nfc|global|international|emea|usa|china|india|korea|japan|version|edition|gsm|cdma|na|jp|cn|hk|kr|tw|au|eu|in|br|ru|kz|ca|mx|sa|uae|belgium|canada|chile|puerto|rico|czech|belarus|russia|brazil|mexico|argentina|colombia|peru|spain|france|germany|italy|uk|uae|egypt|thailand|vietnam|malaysia|singapore|indonesia|philippines|australia|newzealand)$/i

/** 取 slug 里的型号主体，遇到型号代码、地区、存储等噪声片段就截断 */
function modelPart(slug: string) {
  const kept: string[] = []
  for (const t of slug.split('-')) {
    if (NOISE_TOKEN.test(t) || /^[a-z]{3,}\d{1,4}$/i.test(t)) break
    kept.push(t)
  }
  return kept.join(' ').trim()
}

function baseKey(name: string) {
  return name
    .replace(/^[A-Za-z]{1,4}[- ]?\d{2,4}[A-Za-z0-9-]*\s+/, '')
    .toLowerCase()
    .replace(/[（(][^）)]*[）)]/g, ' ')
    .replace(/\b(dual sim|lte|5g|4g|nfc|global|international|emea|usa|china|india|korea|japan|version|edition)\b/g, ' ')
    .replace(/\b\d+\s*(gb|tb)\b/g, ' ')
    .replace(/\b[a-z]\d{3,4}\b/g, ' ')
    .replace(/\b(ru|kz|cn|hk|jp|ca|mx|sa|kr|tw|au|eu|in|br|us|uae)\b/g, ' ')
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 用型号里的 1~2 位数字粗略判断代际，数字越大越新（跳过 5G 里的 5 和四位型号代码） */
function recency(name: string) {
  const matches = [...name.matchAll(/(^|[^\d])(\d{1,2})(?![\d])/g)]
  for (const m of matches) {
    const v = parseInt(m[2], 10)
    if (!Number.isFinite(v) || v < 1) continue
    const idx = (m.index ?? 0) + m[1].length
    const after = name.slice(idx + m[2].length, idx + m[2].length + 1).toLowerCase()
    if (after === 'g') continue
    return v
  }
  return 0
}

function yearOf(v: any): number | null {
  if (!v) return null
  const m = String(v).match(/(19|20)\d{2}/)
  return m ? parseInt(m[0], 10) : null
}

async function mapLimit<T>(arr: T[], limit: number, fn: (x: T) => Promise<void>) {
  let cursor = 0
  const runners = Array.from({ length: Math.min(limit, arr.length) }, async () => {
    while (cursor < arr.length) {
      const i = cursor++
      await fn(arr[i])
    }
  })
  await Promise.all(runners)
}

async function scan() {
  if (!selectedBrands.value.length) {
    toast('先选至少一个品牌')
    return
  }
  scanning.value = true
  scanned.value = false
  scannedItems.value = []
  picked.value = []
  detailProgress.value = 0
  detailTotal.value = 0
  try {
    const list = await loadIndex('smartphones')
    indexSize.value = list.length

    const byBrand = new Map<string, Map<string, TechItem>>()
    for (const item of list) {
      const rule = BRANDS.find(
        (r) =>
          selectedBrands.value.includes(r.id) &&
          (r.slugRe.test(item.slug) || r.re.test(item.name))
      )
      if (!rule) continue
      // 用 slug 的型号主体归一化：去掉地区版、存储版等变体后缀
      const key = modelPart(item.slug).toLowerCase() || baseKey(item.name)
      if (!key) continue
      let bucket = byBrand.get(rule.id)
      if (!bucket) {
        bucket = new Map()
        byBrand.set(rule.id, bucket)
      }
      const prev = bucket.get(key)
      if (!prev || item.slug.length < prev.slug.length) bucket.set(key, item)
    }

    const picks: { item: TechItem; brandId: string; brandName: string }[] = []
    for (const rule of BRANDS) {
      const bucket = byBrand.get(rule.id)
      if (!bucket) continue
      Array.from(bucket.values())
        .sort(
          (a, b) =>
            recency(modelPart(b.slug) + ' ' + b.name) -
              recency(modelPart(a.slug) + ' ' + a.name) ||
            a.slug.length - b.slug.length
        )
        .slice(0, PER_BRAND)
        .forEach((item) => picks.push({ item, brandId: rule.id, brandName: rule.name }))
    }

    detailTotal.value = picks.length
    const out: CandItem[] = []
    await mapLimit(picks, 8, async (p) => {
      try {
        const d = await fetchDevice('smartphones', p.item.slug)
        detailMap.set(p.item.slug, d)
        const brandName = d.brand?.name || p.brandName
        out.push({
          slug: p.item.slug,
          brandId: p.brandId,
          brand: brandName,
          name: prettyDeviceName(d.name || p.item.name, brandName),
          year: yearOf(d.release_date)
        })
      } catch {
        /* 单条失败跳过 */
      } finally {
        detailProgress.value++
      }
    })

    const seen = new Set<string>()
    scannedItems.value = out
      .filter((c) => {
        const k = `${c.brandId}|${c.name}`.toLowerCase()
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
      .sort((a, b) => (b.year || 0) - (a.year || 0) || recency(b.name) - recency(a.name))
    scanned.value = true
    preselect()
    if (!candidates.value.length) {
      toast(onlyRecent.value ? `近三年没有匹配机型，可关闭「仅近三年」看看` : '没有匹配到机型')
    }
  } catch {
    toast('索引下载失败，请检查网络后重试')
  } finally {
    scanning.value = false
  }
}

const candidates = computed<CandItem[]>(() => {
  if (!onlyRecent.value) return scannedItems.value
  return scannedItems.value.filter((c) => c.year !== null && c.year >= CUTOFF_YEAR)
})

const pickedSet = computed(() => new Set(picked.value))

function preselect() {
  const counts = new Map<string, number>()
  const next: string[] = []
  for (const c of candidates.value) {
    const n = counts.get(c.brandId) || 0
    if (n < 8) next.push(c.slug)
    counts.set(c.brandId, n + 1)
  }
  picked.value = next
}

watch(onlyRecent, () => {
  const allowed = new Set(candidates.value.map((c) => c.slug))
  picked.value = picked.value.filter((s) => allowed.has(s))
})

function toggle(slug: string) {
  const i = picked.value.indexOf(slug)
  if (i >= 0) picked.value.splice(i, 1)
  else picked.value.push(slug)
}

function toggleAll() {
  if (picked.value.length === candidates.value.length) picked.value = []
  else picked.value = candidates.value.map((c) => c.slug)
}

async function importSelected() {
  if (!picked.value.length) {
    toast('先勾选要导入的机型')
    return
  }
  importing.value = true
  progress.value = 0
  total.value = picked.value.length
  importedCount.value = 0
  const existing = new Set(
    (await db.products.toArray()).map((p) => `${p.brand}|${p.model}`.toLowerCase())
  )
  for (const slug of picked.value) {
    try {
      const detail = detailMap.get(slug) || (await fetchDevice('smartphones', slug))
      const product = mapToProduct('phone', detail)
      const key = `${product.brand}|${product.model}`.toLowerCase()
      if (!existing.has(key)) {
        product.id = (await db.products.add(product)) as number
        existing.add(key)
        importedCount.value++
      }
    } catch {
      /* 单条失败不影响整批 */
    }
    progress.value++
  }
  importing.value = false
  toast(`导入完成，新增 ${importedCount.value} 款`)
  emit('done', importedCount.value)
}
</script>

<template>
  <div v-if="open" class="modal-mask" @click.self="!importing && emit('close')">
    <div class="modal" style="max-width: 860px">
      <div class="modal-head">
        <span>批量导入机型</span>
        <button class="btn icon" :disabled="importing" @click="emit('close')">×</button>
      </div>

      <div class="modal-body">
        <div class="section-title">选择品牌</div>
        <div class="brands">
          <button
            v-for="b in BRANDS"
            :key="b.id"
            class="pill"
            :class="{ on: selectedBrands.includes(b.id) }"
            :disabled="importing"
            @click="
              selectedBrands.includes(b.id)
                ? (selectedBrands = selectedBrands.filter((x) => x !== b.id))
                : selectedBrands.push(b.id)
            "
          >
            {{ b.name }}
          </button>
        </div>
        <p class="hint" style="margin: 10px 0 0">
          每个品牌取 24 个主型号，逐个读取详情后显示真实名称与发布年份（自动去掉地区版、存储版等重复变体）。
        </p>

        <div class="scan-row">
          <button class="btn primary" :disabled="scanning || importing" @click="scan">
            {{
              scanning
                ? detailTotal
                  ? `读取详情 ${detailProgress}/${detailTotal}`
                  : '下载索引中…'
                : '扫描机型'
            }}
          </button>
          <label class="switch">
            <input v-model="onlyRecent" type="checkbox" :disabled="scanning || importing" />
            仅近三年（{{ CUTOFF_YEAR }} 年起）
          </label>
          <span v-if="scanned" class="hint">
            索引 {{ indexSize.toLocaleString() }} 条，筛出 {{ candidates.length }} 个机型
          </span>
        </div>

        <template v-if="candidates.length">
          <div class="list-head">
            <label class="switch">
              <input
                type="checkbox"
                :checked="picked.length === candidates.length"
                :disabled="importing"
                @change="toggleAll"
              />
              全选
            </label>
            <span class="hint">已选 {{ picked.length }} / {{ candidates.length }}</span>
          </div>

          <div class="cand-list">
            <div
              v-for="c in candidates"
              :key="c.slug"
              class="cand-row"
              :class="{ on: pickedSet.has(c.slug) }"
              @click="!importing && toggle(c.slug)"
            >
              <span class="cand-check">{{ pickedSet.has(c.slug) ? '✓' : '' }}</span>
              <span class="cand-brand">{{ c.brand }}</span>
              <span class="cand-name">{{ c.name }}</span>
              <span class="cand-year">{{ c.year || '—' }}</span>
            </div>
          </div>
        </template>

        <div v-if="importing || (progress > 0 && !scanning)" class="progress-wrap">
          <div class="progress"><div class="bar" :style="{ width: (total ? (progress / total) * 100 : 0) + '%' }"></div></div>
          <span class="hint">{{ progress }} / {{ total }} · 已新增 {{ importedCount }} 款</span>
        </div>
      </div>

      <div class="modal-foot">
        <span class="hint left">数据来自 TechAPI，导入后可编辑修正</span>
        <button class="btn" :disabled="importing" @click="emit('close')">关闭</button>
        <button class="btn primary" :disabled="importing || !picked.length" @click="importSelected">
          {{ importing ? '导入中…' : `导入选中 ${picked.length} 款` }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.section-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
  margin-bottom: 10px;
}

.brands {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.scan-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  flex-wrap: wrap;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 8px;
}

.cand-list {
  max-height: 42vh;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 10px;
}

.cand-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  font-size: 13px;
}

.cand-row:last-child {
  border-bottom: 0;
}

.cand-row:hover {
  background: #fafbfd;
}

.cand-row.on {
  background: var(--accent-soft);
}

.cand-check {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  font-size: 10px;
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
}

.cand-row.on .cand-check {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.cand-brand {
  flex: 0 0 62px;
  color: var(--muted);
  font-size: 12px;
}

.cand-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cand-year {
  flex: 0 0 44px;
  text-align: right;
  color: var(--muted);
  font-size: 12px;
}

.progress-wrap {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.progress {
  flex: 1;
  height: 6px;
  border-radius: 4px;
  background: #eef1f5;
  overflow: hidden;
}

.progress .bar {
  height: 100%;
  background: var(--accent);
  transition: width 0.2s;
}
</style>
