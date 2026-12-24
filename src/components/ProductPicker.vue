<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { db } from '@/db'
import type { Category, Product, TechItem } from '@/types'
import { fetchDevice, loadIndex, mapToProduct, resolveResource, searchIndex } from '@/db/techapi'
import { fmtPrice } from '@/utils/format'
import { sortCategories } from '@/utils/categories'
import { placeholderImage, safeImageUrl } from '@/utils/categories'
import { toast } from '@/utils/toast'

const props = defineProps<{
  open: boolean
  categoryId: string
  excludeIds: number[]
  limit: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', ids: number[], categoryId: string): void
  (e: 'create', categoryId: string): void
}>()

const categories = ref<Category[]>([])
const activeCategory = ref('phone')
const products = ref<Product[]>([])
const selected = ref<number[]>([])
const tab = ref<'local' | 'net'>('local')
const query = ref('')
const netQuery = ref('')
const netResults = ref<TechItem[]>([])
const netLoading = ref(false)
const netError = ref('')

async function boot() {
  selected.value = []
  tab.value = 'local'
  query.value = ''
  netQuery.value = ''
  netResults.value = []
  netError.value = ''
  netLoading.value = false
  categories.value = sortCategories(await db.categories.toArray())
  activeCategory.value = props.categoryId || activeCategory.value || categories.value[0]?.id || 'phone'
  await loadProducts()
}

watch(
  () => props.open,
  (v) => {
    if (v) boot()
  }
)

watch(activeCategory, async () => {
  selected.value = []
  netResults.value = []
  await loadProducts()
})

async function loadProducts() {
  const list = await db.products.where('categoryId').equals(activeCategory.value).toArray()
  products.value = list.sort((a, b) => (a.brand + a.model).localeCompare(b.brand + b.model, 'zh'))
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return products.value.filter((p) => {
    if (!q) return true
    return (p.brand + ' ' + p.model).toLowerCase().includes(q)
  })
})

function toggle(id?: number) {
  if (id === undefined) return
  if (props.excludeIds.includes(id)) return
  const i = selected.value.indexOf(id)
  if (i >= 0) {
    selected.value.splice(i, 1)
    return
  }
  if (selected.value.length >= props.limit) {
    toast(props.limit <= 0 ? '对比台已满 4 款' : `最多还能选 ${props.limit} 款`)
    return
  }
  selected.value.push(id)
}

async function doSearch() {
  const resource = resolveResource(activeCategory.value)
  if (!resource) {
    netError.value = '该品类暂不支持网络导入，请手动新建产品'
    return
  }
  if (!netQuery.value.trim()) return
  netLoading.value = true
  netError.value = ''
  netResults.value = []
  try {
    const list = await loadIndex(resource)
    netResults.value = searchIndex(list, netQuery.value, 24)
    if (!netResults.value.length) netError.value = '没有找到匹配机型，换个关键词试试（建议用英文型号）'
  } catch (e: any) {
    netError.value = '网络请求失败：' + (e?.message || String(e))
  } finally {
    netLoading.value = false
  }
}

async function importOne(item: TechItem) {
  const resource = resolveResource(activeCategory.value)
  if (!resource) return
  netLoading.value = true
  try {
    const detail = await fetchDevice(resource, item.slug)
    const mapped = mapToProduct(activeCategory.value, detail)
    const id = await db.products.add(mapped)
    mapped.id = id as number
    products.value.unshift(mapped)
    if (selected.value.length < props.limit) selected.value.push(mapped.id)
    toast(`已导入 ${mapped.model}`)
  } catch (e) {
    toast('导入失败，请稍后重试')
  } finally {
    netLoading.value = false
  }
}

function confirm() {
  if (!selected.value.length) return
  emit('confirm', selected.value.slice(), activeCategory.value)
}
</script>

<template>
  <div v-if="open" class="modal-mask" @click.self="emit('close')">
    <div class="modal">
      <div class="modal-head">
        <span>添加产品</span>
        <button class="btn icon" @click="emit('close')">×</button>
      </div>

      <div class="modal-body">
        <div class="seg" style="margin-bottom: 14px">
          <button :class="{ on: tab === 'local' }" @click="tab = 'local'">产品库</button>
          <button :class="{ on: tab === 'net' }" @click="tab = 'net'">网络导入</button>
        </div>

        <div v-if="!categoryId" class="lib-filters" style="margin-bottom: 12px">
          <button
            v-for="c in categories"
            :key="c.id"
            class="pill"
            :class="{ on: activeCategory === c.id }"
            @click="activeCategory = c.id"
          >
            {{ c.name }}
          </button>
        </div>

        <template v-if="tab === 'local'">
          <input v-model="query" class="input" placeholder="搜索品牌或型号" />
          <div class="pick-list">
            <div
              v-for="p in filtered"
              :key="p.id"
              class="pick-row"
              :class="{ disabled: excludeIds.includes(p.id ?? -1) }"
              @click="toggle(p.id)"
            >
              <div class="pick-check" :class="{ on: selected.includes(p.id ?? -1) }">✓</div>
              <div class="pick-thumb">
                <img v-if="safeImageUrl(p.image)" :src="safeImageUrl(p.image)" alt="" />
                <img v-else :src="placeholderImage(p.brand, p.categoryId, p.model)" alt="" />
              </div>
              <div class="pick-meta">
                <b>{{ p.brand }} {{ p.model }}</b>
                <span>{{ p.releaseDate || '未填上市时间' }} · {{ fmtPrice(p.price) }}</span>
              </div>
              <span v-if="excludeIds.includes(p.id ?? -1)" class="hint">已在对比台</span>
            </div>
            <div v-if="!filtered.length" class="empty" style="padding: 32px 10px">
              这个品类下还没有产品，点左下角「新建产品」
            </div>
          </div>
        </template>

        <template v-else>
          <div style="display: flex; gap: 8px">
            <input
              v-model="netQuery"
              class="input"
              placeholder="输入型号，如 iPhone 16 Pro / Galaxy S25 Ultra"
              @keydown.enter="doSearch"
            />
            <button class="btn" :disabled="netLoading" @click="doSearch">
              {{ netLoading ? '查询中…' : '搜索' }}
            </button>
          </div>
          <p class="hint" style="margin: 10px 0 0">
            数据来自 TechAPI 开放数据集，导入后可自行修改；国产机型覆盖有限，缺失时请手动新建。
          </p>
          <p v-if="netError" class="hint" style="color: var(--warn); margin-top: 8px">{{ netError }}</p>

          <div class="pick-list">
            <div v-for="item in netResults" :key="item.slug" class="pick-row">
              <div class="pick-meta">
                <b>{{ item.name }}</b>
                <span>{{ item.slug }}</span>
              </div>
              <button class="btn sm" :disabled="netLoading" @click="importOne(item)">导入</button>
            </div>
          </div>
        </template>
      </div>

      <div class="modal-foot">
        <button class="btn ghost left" @click="emit('create', activeCategory)">＋ 新建产品</button>
        <span class="hint" style="margin-right: 8px">已选 {{ selected.length }} / {{ limit }}</span>
        <button class="btn" @click="emit('close')">取消</button>
        <button class="btn primary" :disabled="!selected.length" @click="confirm">确定</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pick-list {
  margin-top: 12px;
  max-height: 46vh;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 10px;
}

.pick-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  transition: background 0.12s;
}

.pick-row:last-child {
  border-bottom: 0;
}

.pick-row:hover {
  background: #fafbfd;
}

.pick-row.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pick-check {
  width: 17px;
  height: 17px;
  flex: 0 0 17px;
  border: 1px solid var(--line-strong);
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: transparent;
}

.pick-check.on {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.pick-thumb {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border-radius: 7px;
  background: #f2f4f7;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--muted);
  font-weight: 700;
}

.pick-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.pick-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pick-meta b {
  font-weight: 600;
  font-size: 13.5px;
}

.pick-meta span {
  color: var(--muted);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
