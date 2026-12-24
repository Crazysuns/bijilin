<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { db } from '@/db'
import type { Category, Comparison, FieldDef, GroupDef, ParamValue, Product } from '@/types'
import {
  addToCompare,
  annotationOf,
  clearCompare,
  compareAnnotations,
  compareCategory,
  compareIds,
  LIMIT,
  loadCompare,
  removeFromCompare,
  setAnnotation,
  setProductOrder
} from '@/stores/compare'
import { bestIndexOf, fmtPrice, fmtValue, isNum } from '@/utils/format'
import { categoryIcon, placeholderImage, safeImageUrl } from '@/utils/categories'
import { toast } from '@/utils/toast'
import { go } from '@/stores/ui'
import ProductPicker from '@/components/ProductPicker.vue'
import ProductEditor from '@/components/ProductEditor.vue'

const category = ref<Category | null>(null)
const products = ref<Product[]>([])
const collapsed = ref<string[]>([])
const sort = ref<{ key: string; dir: 'asc' | 'desc' } | null>(null)
const annotateMode = ref(false)
const editing = ref('')
const editText = ref('')
const pickerOpen = ref(false)
const editorOpen = ref(false)
const editorCategory = ref('phone')
const plans = ref<Comparison[]>([])
const planListOpen = ref(false)
const planSaveOpen = ref(false)
const planTitle = ref('')
const planNote = ref('')
const dragKey = ref('')
const groupOrder = ref<string[]>([])
const diffOnly = ref(localStorage.getItem('bj.diffOnly') === '1')
const colDragIdx = ref(-1)

function orderKey(id?: string) {
  return `bj.groupOrder.${id || 'none'}`
}

function loadGroupOrder(id?: string) {
  try {
    const raw = localStorage.getItem(orderKey(id))
    groupOrder.value = raw ? JSON.parse(raw) : []
  } catch {
    groupOrder.value = []
  }
}

async function load() {
  if (compareCategory.value) {
    category.value = (await db.categories.get(compareCategory.value)) || null
  } else {
    category.value = null
  }
  loadGroupOrder(category.value?.id)
  if (compareIds.value.length) {
    const rows = await db.products.bulkGet(compareIds.value)
    products.value = rows.filter((p): p is Product => !!p)
  } else {
    products.value = []
  }
  plans.value = await db.comparisons.orderBy('updatedAt').reverse().toArray()
}

onMounted(load)

const groups = computed<GroupDef[]>(() => {
  const raw = category.value ? category.value.groups : []
  // 过滤 hidden 字段 + 跳过全 hidden 的分组
  const base = raw
    .map((g) => ({ ...g, fields: g.fields.filter((f) => !f.hidden) }))
    .filter((g) => g.fields.length > 0)
  if (!groupOrder.value.length) return base
  const map = new Map(base.map((g) => [g.key, g]))
  const ordered: GroupDef[] = []
  for (const k of groupOrder.value) {
    const g = map.get(k)
    if (g) {
      ordered.push(g)
      map.delete(k)
    }
  }
  return [...ordered, ...base.filter((g) => map.has(g.key))]
})

/** 差异折叠模式下，每个分组实际要显示的字段 */
function groupFields(grp: GroupDef): FieldDef[] {
  if (!diffOnly.value) return grp.fields
  return grp.fields.filter((f) => {
    const s = new Set(viewProducts.value.map((p) => String(valueOf(p, f) ?? '')))
    return s.size > 1
  })
}

const allFields = computed<FieldDef[]>(() => groups.value.flatMap((g) => g.fields))

const viewProducts = computed<Product[]>(() => {
  const list = products.value.slice()
  const s = sort.value
  if (!s) return list
  const field = allFields.value.find((f) => f.key === s.key)
  if (!field) return list
  list.sort((a, b) => {
    const va = valueOf(a, field)
    const vb = valueOf(b, field)
    const na = isNum(va) ? va : null
    const nb = isNum(vb) ? vb : null
    if (na === null && nb === null) return 0
    if (na === null) return 1
    if (nb === null) return -1
    return s.dir === 'asc' ? na - nb : nb - na
  })
  return list
})

function valueOf(p: Product, field: FieldDef): ParamValue {
  return p.values[field.key] ?? null
}

function display(p: Product, field: FieldDef): string {
  return fmtValue(p.values[field.key] ?? null, field)
}

function bestId(field: FieldDef): number | null {
  const vals = viewProducts.value.map((p) => valueOf(p, field))
  const idx = bestIndexOf(vals, field)
  return idx >= 0 ? viewProducts.value[idx].id ?? null : null
}

function diffCount(group: GroupDef): number {
  return group.fields.filter((field) => {
    const uniq = new Set(viewProducts.value.map((p) => String(valueOf(p, field) ?? '')))
    return uniq.size > 1
  }).length
}

function isCollapsed(key: string) {
  return collapsed.value.includes(key)
}

function toggleGroup(key: string) {
  const i = collapsed.value.indexOf(key)
  if (i >= 0) collapsed.value.splice(i, 1)
  else collapsed.value.push(key)
}

function onDragStart(key: string) {
  dragKey.value = key
}

function onDropGroup(targetKey: string) {
  const keys = groups.value.map((g) => g.key)
  const from = keys.indexOf(dragKey.value)
  const to = keys.indexOf(targetKey)
  dragKey.value = ''
  if (from < 0 || to < 0 || from === to) return
  keys.splice(to, 0, keys.splice(from, 1)[0])
  groupOrder.value = keys
  try {
    localStorage.setItem(orderKey(category.value?.id), JSON.stringify(keys))
  } catch {
    /* 忽略存储失败 */
  }
}

function toggleDiffOnly() {
  diffOnly.value = !diffOnly.value
  localStorage.setItem('bj.diffOnly', diffOnly.value ? '1' : '0')
}

/** 列拖拽：开始 */
function onDragStartCol(idx: number, e: DragEvent) {
  colDragIdx.value = idx
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
/** 列拖拽：经过 */
function onDragOverCol(e: DragEvent) {
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
}
/** 列拖拽：放下 */
function onDropCol(targetIdx: number) {
  const from = colDragIdx.value
  colDragIdx.value = -1
  if (from < 0 || from === targetIdx) return
  const ids = compareIds.value.slice()
  ids.splice(targetIdx, 0, ids.splice(from, 1)[0])
  setProductOrder(ids)
  load()
}

function toggleSort(field: FieldDef) {
  if (!field.dir) return
  if (!sort.value || sort.value.key !== field.key) {
    sort.value = { key: field.key, dir: field.dir === 'up' ? 'desc' : 'asc' }
  } else if (sort.value.dir === (field.dir === 'up' ? 'desc' : 'asc')) {
    sort.value = { key: field.key, dir: field.dir === 'up' ? 'asc' : 'desc' }
  } else {
    sort.value = null
  }
}

function startEdit(p: Product, field: FieldDef) {
  if (!annotateMode.value || p.id === undefined) return
  const key = `${p.id}:${field.key}`
  if (editing.value === key) return
  editing.value = key
  editText.value = annotationOf(p.id, field.key)
  nextTick(() => {
    const input = document.querySelector<HTMLInputElement>('.cell-note-input')
    input?.focus()
  })
}

function commitEdit(p: Product, field: FieldDef) {
  if (p.id === undefined) return
  setAnnotation(p.id, field.key, editText.value)
  editing.value = ''
}

function removeProduct(id?: number) {
  if (id === undefined) return
  removeFromCompare(id)
  load()
}

function doClear() {
  if (compareIds.value.length && !window.confirm('清空对比台？产品本身不会被删除。')) return
  clearCompare()
  load()
}

async function onPicked(ids: number[], categoryId: string) {
  pickerOpen.value = false
  const r = addToCompare(ids, categoryId)
  if (r.msg) toast(r.msg)
  await load()
}

function onCreate(categoryId: string) {
  pickerOpen.value = false
  editorCategory.value = categoryId
  editorOpen.value = true
}

async function onSaved(p: Product) {
  editorOpen.value = false
  if (p.id !== undefined) {
    addToCompare([p.id], p.categoryId)
    await load()
    toast('已加入对比台')
  }
}

function openEditorForCurrent() {
  editorCategory.value = compareCategory.value || 'phone'
  editorOpen.value = true
}

function openPlanSave() {
  const names = products.value.map((p) => p.model)
  planTitle.value = names.length ? names.join(' vs ') : '新的对比方案'
  planNote.value = ''
  planSaveOpen.value = true
}

async function savePlan() {
  const title = planTitle.value.trim()
  if (!title) {
    toast('请填写方案名称')
    return
  }
  if (!compareIds.value.length || !compareCategory.value) return
  const payload: Comparison = {
    title,
    categoryId: compareCategory.value,
    productIds: compareIds.value.slice(),
    annotations: JSON.parse(JSON.stringify(compareAnnotations.value)),
    note: planNote.value.trim(),
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
  await db.comparisons.add(payload)
  planSaveOpen.value = false
  await load()
  toast('方案已保存')
}

async function applyPlan(p: Comparison) {
  loadCompare({ categoryId: p.categoryId, productIds: p.productIds, annotations: p.annotations })
  planListOpen.value = false
  await load()
  toast('已载入方案')
}

async function deletePlan(p: Comparison) {
  if (p.id === undefined) return
  if (!window.confirm(`删除方案「${p.title}」？`)) return
  await db.comparisons.delete(p.id)
  await load()
  toast('已删除')
}

const titleSub = computed(() => {
  if (!category.value) return '选几款产品放在一起，差异一眼可见'
  return `${category.value.name} · 最多 ${LIMIT} 款并排对比`
})
</script>

<template>
  <div class="page-head">
    <div>
      <h1>对比台</h1>
      <p class="sub">{{ titleSub }}</p>
    </div>
    <div class="head-actions">
      <button v-if="products.length" class="btn sm" @click="openPlanSave">保存方案</button>
      <button class="btn sm" @click="planListOpen = true">
        方案{{ plans.length ? `（${plans.length}）` : '' }}
      </button>
      <button v-if="products.length" class="chip" :class="{ on: annotateMode }" @click="annotateMode = !annotateMode">
        ✎ 标注{{ annotateMode ? '中' : '' }}
      </button>
      <button v-if="products.length" class="btn sm" @click="doClear">清空</button>
      <button class="btn sm primary" @click="pickerOpen = true">＋ 添加产品</button>
    </div>
  </div>

  <div v-if="!products.length" class="panel">
    <div class="empty">
      <div class="big">⚖</div>
      <div>对比台还是空的</div>
      <div class="hint">从产品库挑选 2~4 款同品类产品，参数差异会自动标出最优值</div>
      <div style="margin-top: 18px; display: flex; gap: 8px; justify-content: center">
        <button class="btn primary" @click="pickerOpen = true">添加产品</button>
        <button class="btn" @click="go('library')">去产品库看看</button>
      </div>
    </div>
  </div>

  <div v-else class="cmp-wrap">
    <div class="cmp-toolbar">
      <div class="left">
        <span class="chip on">{{ category ? category.name : '未分类' }}</span>
        <span class="hint">已选 {{ products.length }} / {{ LIMIT }}</span>
        <span v-if="annotateMode" class="hint">点击任意参数格可写备注</span>
      </div>
      <div class="right">
        <button class="chip" :class="{ on: diffOnly }" @click="toggleDiffOnly">
          {{ diffOnly ? '只看差异' : '显示全部' }}
        </button>
        <span class="hint">红色 = 该行最优</span>
        <button class="btn sm ghost" @click="openEditorForCurrent">新建产品</button>
      </div>
    </div>

    <div class="cmp-scroll">
      <table class="cmp-table">
        <thead>
          <tr>
            <th class="rowhead">参数</th>
            <th
              v-for="(p, idx) in viewProducts"
              :key="p.id"
              class="cmp-head-cell"
              draggable="true"
              @dragstart="onDragStartCol(idx, $event)"
              @dragover="onDragOverCol"
              @drop="onDropCol(idx)"
            >
              <div class="prod-head">
                <span class="col-drag" title="拖动调整顺序">⋮⋮</span>
                <div class="prod-thumb">
                  <img v-if="safeImageUrl(p.image)" :src="safeImageUrl(p.image)" alt="" />
                  <img v-else :src="placeholderImage(p.brand, p.categoryId, p.model)" alt="" />
                </div>
                <div class="prod-meta">
                  <div class="prod-brand">{{ p.brand }}</div>
                  <div class="prod-model">{{ p.model }}</div>
                  <div class="prod-price">{{ fmtPrice(p.price) }}</div>
                </div>
                <button class="btn icon" title="移出对比" @click="removeProduct(p.id)">×</button>
              </div>
            </th>
            <th v-if="viewProducts.length < LIMIT" class="add-col">
              <button @click="pickerOpen = true">＋ 添加产品</button>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="grp in (diffOnly ? groups.filter(g => groupFields(g).length > 0) : groups)" :key="grp.key">
            <tr
              class="group-row"
              draggable="true"
              @dragstart="onDragStart(grp.key)"
              @dragover.prevent
              @drop="onDropGroup(grp.key)"
            >
              <td class="rowhead grow" @click="toggleGroup(grp.key)">
                <span class="drag-handle" title="拖动排序">⋮⋮</span>
                <span class="caret" :class="{ open: !isCollapsed(grp.key) }">›</span>{{ grp.label }}
              </td>
              <td :colspan="viewProducts.length + (viewProducts.length < LIMIT ? 1 : 0)">
                <span v-if="diffCount(grp)" class="hint">{{ diffCount(grp) }} 项差异</span>
              </td>
            </tr>
            <template v-if="!isCollapsed(grp.key)">
              <tr v-for="field in groupFields(grp)" :key="field.key">
                <td class="rowhead">
                  <span
                    :style="{ cursor: field.dir ? 'pointer' : 'default' }"
                    :title="field.dir ? '点击按此参数排序' : ''"
                    @click="toggleSort(field)"
                    >{{ field.label }}</span
                  >
                  <span v-if="sort && sort.key === field.key" style="color: var(--accent)">
                    {{ sort.dir === 'desc' ? '↓' : '↑' }}
                  </span>
                </td>
                <td
                  v-for="p in viewProducts"
                  :key="p.id"
                  class="cell"
                  :class="{
                    best: bestId(field) === p.id,
                    missing: valueOf(p, field) === null || valueOf(p, field) === ''
                  }"
                  @click="startEdit(p, field)"
                >
                  <div class="cell-value">{{ display(p, field) }}</div>
                  <div v-if="annotationOf(p.id ?? 0, field.key)" class="cell-note">
                    {{ annotationOf(p.id ?? 0, field.key) }}
                  </div>
                  <input
                    v-if="editing === `${p.id}:${field.key}`"
                    v-model="editText"
                    class="cell-note-input"
                    placeholder="写一条备注，回车保存"
                    @click.stop
                    @keydown.enter="commitEdit(p, field)"
                    @blur="commitEdit(p, field)"
                  />
                </td>
                <td v-if="viewProducts.length < LIMIT"></td>
              </tr>
            </template>
          </template>
        </tbody>
      </table>
    </div>
  </div>

  <ProductPicker
    :open="pickerOpen"
    :category-id="compareCategory"
    :exclude-ids="compareIds"
    :limit="LIMIT - products.length"
    @close="pickerOpen = false"
    @confirm="onPicked"
    @create="onCreate"
  />
  <ProductEditor
    :open="editorOpen"
    :category-id="editorCategory"
    :product="null"
    @close="editorOpen = false"
    @saved="onSaved"
  />

  <div v-if="planSaveOpen" class="modal-mask" @click.self="planSaveOpen = false">
    <div class="modal narrow">
      <div class="modal-head">
        <span>保存对比方案</span>
        <button class="btn icon" @click="planSaveOpen = false">×</button>
      </div>
      <div class="modal-body">
        <label class="field-label">方案名称</label>
        <input v-model="planTitle" class="input" maxlength="40" />
        <label class="field-label" style="margin-top: 14px">备注（选填）</label>
        <textarea v-model="planNote" class="textarea" placeholder="例如：2026 年换机候选" />
      </div>
      <div class="modal-foot">
        <button class="btn" @click="planSaveOpen = false">取消</button>
        <button class="btn primary" @click="savePlan">保存</button>
      </div>
    </div>
  </div>

  <div v-if="planListOpen" class="modal-mask" @click.self="planListOpen = false">
    <div class="modal narrow">
      <div class="modal-head">
        <span>我的方案</span>
        <button class="btn icon" @click="planListOpen = false">×</button>
      </div>
      <div class="modal-body">
        <div v-if="!plans.length" class="empty" style="padding: 26px 10px">
          还没有保存过方案
          <br />
          <span class="hint">对比好后点「保存方案」即可</span>
        </div>
        <div v-for="p in plans" :key="p.id" class="plan-row">
          <div class="plan-meta">
            <b>{{ p.title }}</b>
            <span>{{ p.productIds.length }} 款产品 · {{ p.note || '无备注' }}</span>
          </div>
          <button class="btn sm" @click="applyPlan(p)">载入</button>
          <button class="btn sm ghost" @click="deletePlan(p)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plan-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.plan-row:last-child {
  border-bottom: 0;
}

.plan-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.plan-meta b {
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plan-meta span {
  color: var(--muted);
  font-size: 12px;
}

.col-drag {
  cursor: grab;
  color: var(--muted);
  font-size: 13px;
  letter-spacing: -2px;
  padding: 0 4px;
  user-select: none;
}

.col-drag:active {
  cursor: grabbing;
}
</style>
