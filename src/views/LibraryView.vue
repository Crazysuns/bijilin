<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { db } from '@/db'
import type { Category, Product } from '@/types'
import { addToCompare, removeFromCompare } from '@/stores/compare'
import { fmtPrice, fmtValue } from '@/utils/format'
import { sortCategories } from '@/utils/categories'
import { placeholderImage, safeImageUrl } from '@/utils/categories'
import { toast } from '@/utils/toast'
import { go, libraryCategory } from '@/stores/ui'
import ProductEditor from '@/components/ProductEditor.vue'
import BulkImport from '@/components/BulkImport.vue'

const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const query = ref('')
const editorOpen = ref(false)
const editing = ref<Product | null>(null)
const editorCategory = ref('phone')
const bulkOpen = ref(false)

async function load() {
  categories.value = sortCategories(await db.categories.toArray())
  products.value = await db.products.orderBy('updatedAt').reverse().toArray()
  if (!editorCategory.value) editorCategory.value = categories.value[0]?.id || 'phone'
}

onMounted(load)

const activeName = computed(() => {
  if (libraryCategory.value === 'all') return '全部产品'
  return categories.value.find((c) => c.id === libraryCategory.value)?.name || '产品'
})

function catName(id: string) {
  return categories.value.find((c) => c.id === id)?.name || id
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return products.value.filter((p) => {
    if (libraryCategory.value !== 'all' && p.categoryId !== libraryCategory.value) return false
    if (!q) return true
    return (p.brand + ' ' + p.model).toLowerCase().includes(q)
  })
})

const BRAND_ORDER = ['华为', '苹果', '小米', 'Vivo', 'OPPO', '荣耀', '其他']

/** 品牌归并：红米→小米，一加→OPPO */
function normBrand(raw: string): string {
  const s = (raw || '').toLowerCase()
  if (/红米|redmi|小米|xiaomi/.test(s)) return '小米'
  if (/一加|oneplus|oppo/.test(s)) return 'OPPO'
  if (/华为|huawei/.test(s)) return '华为'
  if (/苹果|apple/.test(s)) return '苹果'
  if (/vivo|iqoo/.test(s)) return 'Vivo'
  if (/荣耀|honor/.test(s)) return '荣耀'
  return '其他'
}

const LOGO_MAP: Record<string, string> = {
  华为: 'huawei',
  苹果: 'apple',
  小米: 'xiaomi',
  Vivo: 'vivo',
  OPPO: 'oppo',
  荣耀: 'honor',
  其他: 'other'
}

function logoOf(brand: string) {
  return `/brands/${LOGO_MAP[brand] || 'other'}.svg`
}

const sections = computed(() => {
  if (libraryCategory.value === 'all') {
    return [{ brand: '', items: filtered.value }]
  }
  const map = new Map<string, Product[]>()
  for (const p of filtered.value) {
    const b = normBrand(p.brand)
    if (!map.has(b)) map.set(b, [])
    map.get(b)!.push(p)
  }
  return BRAND_ORDER.filter((b) => map.has(b)).map((b) => ({ brand: b, items: map.get(b)! }))
})

function specOf(p: Product) {
  const c = categories.value.find((x) => x.id === p.categoryId)
  if (!c) return ''
  const out: string[] = []
  for (const g of c.groups) {
    for (const f of g.fields) {
      const v = p.values[f.key]
      if (v !== null && v !== undefined && v !== '') {
        out.push(`${f.label} ${fmtValue(v, f)}`)
      }
      if (out.length >= 3) return out.join(' · ')
    }
  }
  return out.join(' · ')
}

function openNew() {
  editing.value = null
  editorCategory.value =
    libraryCategory.value === 'all' ? categories.value[0]?.id || 'phone' : libraryCategory.value
  editorOpen.value = true
}

function openEdit(p: Product) {
  editing.value = p
  editorCategory.value = p.categoryId
  editorOpen.value = true
}

async function onSaved() {
  editorOpen.value = false
  await load()
}

async function onBulkDone() {
  await load()
}

async function del(p: Product) {
  if (!window.confirm(`删除「${p.brand} ${p.model}」？此操作不可撤销。`)) return
  if (p.id !== undefined) {
    await db.products.delete(p.id)
    removeFromCompare(p.id)
  }
  await load()
  toast('已删除')
}

function toCompare(p: Product) {
  if (p.id === undefined) return
  const r = addToCompare([p.id], p.categoryId)
  if (r.msg) toast(r.msg)
  go('compare')
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>{{ activeName }}</h1>
      <p class="sub">共 {{ filtered.length }} 款产品，支持手动录入与网络导入</p>
    </div>
    <div class="head-actions">
      <button class="btn sm" @click="bulkOpen = true">批量导入</button>
      <button class="btn sm primary" @click="openNew">＋ 新建产品</button>
    </div>
  </div>

  <div class="lib-toolbar">
    <span class="hint">{{ filtered.length }} 款</span>
    <input v-model="query" class="input" style="max-width: 240px" placeholder="搜索品牌或型号" />
  </div>

  <div v-if="!filtered.length" class="panel">
    <div class="empty">
      <div class="big">▦</div>
      <div>这个分类下还没有产品</div>
      <div class="hint">新建一款，或者用右上角「批量导入」拉取</div>
    </div>
  </div>

  <div v-else :class="libraryCategory === 'all' ? '' : 'brand-strip'">
    <section v-for="sec in sections" :key="sec.brand || 'all'" :class="{ 'brand-section': !!sec.brand }">
      <div v-if="sec.brand" class="brand-head">
        <img class="brand-logo" :src="logoOf(sec.brand)" :alt="sec.brand" />
        <span class="brand-name">{{ sec.brand }}</span>
        <span class="hint">{{ sec.items.length }} 款</span>
      </div>

      <div class="lib-grid">
        <div v-for="p in sec.items" :key="p.id" class="prod-card">
          <div class="top" style="width: 100%">
            <div class="thumb">
              <img v-if="safeImageUrl(p.image)" :src="safeImageUrl(p.image)" alt="" />
              <img v-else :src="placeholderImage(p.brand, p.categoryId, p.model)" alt="" />
            </div>
            <div style="min-width: 0; flex: 1">
              <div class="brand">{{ p.brand }} · {{ catName(p.categoryId) }}</div>
              <div class="name">{{ p.model }}</div>
              <div class="spec">
                {{ fmtPrice(p.price) }}<span v-if="specOf(p)"> · {{ specOf(p) }}</span>
              </div>
            </div>
          </div>
          <div class="actions">
            <button class="btn sm primary" @click="toCompare(p)">加入对比</button>
            <button class="btn sm" @click="openEdit(p)">编辑</button>
            <button class="btn sm ghost" style="margin-left: auto" @click="del(p)">删除</button>
          </div>
        </div>
      </div>
    </section>
  </div>

  <ProductEditor
    :open="editorOpen"
    :product="editing"
    :category-id="editorCategory"
    @close="editorOpen = false"
    @saved="onSaved"
  />

  <BulkImport :open="bulkOpen" @close="bulkOpen = false" @done="onBulkDone" />
</template>

<style scoped>
.lib-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.brand-strip {
  display: flex;
  gap: 18px;
  align-items: flex-start;
  overflow-x: auto;
  padding-bottom: 10px;
}

.brand-section {
  flex: 0 0 280px;
  width: 280px;
}

.brand-section .lib-grid {
  grid-template-columns: minmax(0, 1fr);
}

.brand-head {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 10px;
  padding-left: 9px;
  border-left: 3px solid var(--accent);
}

.brand-logo {
  height: 18px;
  width: 18px;
  object-fit: contain;
  display: block;
}

.brand-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}
</style>
