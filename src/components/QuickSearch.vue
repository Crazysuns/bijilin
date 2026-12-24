<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { db } from '@/db'
import type { Product } from '@/types'
import { addToCompare, compareCategory, compareIds, LIMIT } from '@/stores/compare'
import { go } from '@/stores/ui'
import { toast } from '@/utils/toast'
import { placeholderImage, safeImageUrl } from '@/utils/categories'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const query = ref('')
const products = ref<Product[]>([])
const idx = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return products.value.slice(0, 40)
  return products.value
    .filter((p) => (p.brand + ' ' + p.model + ' ' + (p.categoryId || '')).toLowerCase().includes(q))
    .slice(0, 40)
})

watch(
  () => props.open,
  (v) => {
    if (v) {
      query.value = ''
      idx.value = 0
      nextTick(() => inputRef.value?.focus())
    }
  }
)

async function load() {
  products.value = await db.products.orderBy('updatedAt').reverse().toArray()
}

onMounted(load)

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    emit('close')
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    idx.value = Math.min(results.value.length - 1, idx.value + 1)
    scrollIntoView()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    idx.value = Math.max(0, idx.value - 1)
    scrollIntoView()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    pick()
  }
}

function scrollIntoView() {
  nextTick(() => {
    const el = listRef.value?.querySelector<HTMLElement>(`.qs-item.active`)
    el?.scrollIntoView({ block: 'nearest' })
  })
}

function pick() {
  const item = results.value[idx.value] || results.value[0]
  if (!item || item.id === undefined) {
    emit('close')
    return
  }
  const ids = compareIds.value.filter((id) => id !== item.id)
  ids.unshift(item.id)
  const r = addToCompare(ids, item.categoryId)
  if (r.msg) toast(r.msg)
  emit('close')
  go('compare')
}

function onResultClick(i: number) {
  idx.value = i
  pick()
}

function close(e?: MouseEvent) {
  if (e && (e.target as HTMLElement).tagName !== 'DIV') return
  emit('close')
}
</script>

<template>
  <div v-if="open" class="qs-mask" @click.self="close">
    <div class="qs-box" @keydown="onKey">
      <div class="qs-input-wrap">
        <span class="qs-mark">⌕</span>
        <input
          ref="inputRef"
          v-model="query"
          class="qs-input"
          placeholder="搜索品牌 / 型号，Enter 进对比台"
          @keydown="onKey"
        />
        <span class="qs-hint">Ctrl + K 再按一次关闭</span>
      </div>
      <div ref="listRef" class="qs-list">
        <div v-if="!results.length" class="qs-empty">没有匹配的产品</div>
        <div
          v-for="(p, i) in results"
          :key="p.id"
          class="qs-item"
          :class="{ active: i === idx }"
          @click="onResultClick(i)"
          @mouseenter="idx = i"
        >
          <div class="qs-thumb">
            <img v-if="safeImageUrl(p.image)" :src="safeImageUrl(p.image)" alt="" />
            <img v-else :src="placeholderImage(p.brand, p.categoryId, p.model)" alt="" />
          </div>
          <div class="qs-main">
            <div class="qs-title">{{ p.brand }} · {{ p.model }}</div>
            <div class="qs-sub">
              {{ p.categoryId }}
              <span v-if="p.price"> · ¥{{ p.price }}</span>
            </div>
          </div>
          <span v-if="compareIds.includes(p.id)" class="qs-tag">对比台</span>
        </div>
      </div>
      <div class="qs-foot">
        <span>↑↓ 选择 · Enter 添加 · Esc 关闭</span>
        <span>对比台已有 {{ compareIds.length }} / {{ LIMIT }} 款</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.qs-mask {
  position: fixed;
  inset: 0;
  background: rgba(20, 28, 50, 0.32);
  backdrop-filter: blur(3px);
  display: flex;
  justify-content: center;
  padding-top: 120px;
  z-index: 999;
}

.qs-box {
  width: 520px;
  max-height: 540px;
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e5e8ef;
  box-shadow: 0 24px 64px rgba(24, 40, 80, 0.18);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.qs-input-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 16px;
  border-bottom: 1px solid #eef1f6;
}

.qs-mark {
  font-size: 17px;
  color: #8a94a6;
  flex: 0 0 auto;
}

.qs-input {
  flex: 1;
  border: 0;
  outline: 0;
  font-size: 15px;
  background: transparent;
  color: var(--text);
}

.qs-input::placeholder {
  color: #a8b0bf;
}

.qs-hint {
  font-size: 11px;
  color: #a8b0bf;
}

.qs-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px;
}

.qs-empty {
  padding: 28px;
  text-align: center;
  color: #a8b0bf;
  font-size: 13px;
}

.qs-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.12s;
}

.qs-item.active {
  background: var(--accent-soft);
}

.qs-thumb {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border-radius: 7px;
  background: #f2f4f7;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-size: 15px;
  font-weight: 600;
  color: var(--muted);
}

.qs-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.qs-main {
  flex: 1;
  min-width: 0;
}

.qs-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qs-sub {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 1px;
}

.qs-tag {
  font-size: 11px;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 2px 7px;
  border-radius: 4px;
  flex: 0 0 auto;
}

.qs-foot {
  display: flex;
  justify-content: space-between;
  padding: 8px 14px;
  border-top: 1px solid #eef1f6;
  font-size: 11px;
  color: #a8b0bf;
  background: #fafbfd;
}
</style>
