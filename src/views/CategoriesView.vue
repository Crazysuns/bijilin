<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { db } from '@/db'
import type { BestDir, Category, FieldDef, GroupDef, Product } from '@/types'
import { sortCategories } from '@/utils/categories'
import { toast } from '@/utils/toast'

const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const activeId = ref('')
const newName = ref('')

const activeCategory = computed(() => categories.value.find((c) => c.id === activeId.value) || null)

async function load() {
  categories.value = sortCategories(await db.categories.toArray())
  products.value = await db.products.toArray()
  if (!categories.value.some((c) => c.id === activeId.value)) {
    activeId.value = categories.value[0]?.id || ''
  }
}

onMounted(load)

function countProducts(id: string) {
  return products.value.filter((p) => p.categoryId === id).length
}

async function save(cat: Category) {
  await db.categories.put(cat)
}

function makeId(prefix: string) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
}

async function addCategory() {
  const name = newName.value.trim()
  if (!name) {
    toast('请填写品类名称')
    return
  }
  const cat: Category = {
    id: makeId('c'),
    name,
    builtin: false,
    groups: [],
    createdAt: Date.now()
  }
  await db.categories.add(cat)
  newName.value = ''
  await load()
  activeId.value = cat.id
  toast('已新建品类，接着添加分组和参数')
}

async function delCategory(cat: Category) {
  const count = countProducts(cat.id)
  if (count > 0) {
    toast(`该品类下还有 ${count} 款产品，先删除产品再删品类`)
    return
  }
  if (!window.confirm(`删除品类「${cat.name}」？`)) return
  await db.categories.delete(cat.id)
  await load()
  toast('已删除')
}

async function addGroup(cat: Category) {
  const group: GroupDef = { key: makeId('g'), label: '新分组', fields: [] }
  cat.groups.push(group)
  await save(cat)
}

async function removeGroup(cat: Category, group: GroupDef) {
  if (!window.confirm(`删除分组「${group.label}」及其下所有参数？`)) return
  cat.groups = cat.groups.filter((g) => g.key !== group.key)
  await save(cat)
}

async function addField(cat: Category, group: GroupDef) {
  const field: FieldDef = { key: makeId('f'), label: '新参数', type: 'text', unit: '', dir: null }
  group.fields.push(field)
  await save(cat)
}

async function removeField(cat: Category, group: GroupDef, field: FieldDef) {
  group.fields = group.fields.filter((f) => f.key !== field.key)
  await save(cat)
}

async function onDir(cat: Category, field: FieldDef, e: Event) {
  const v = (e.target as HTMLSelectElement).value
  field.dir = (v === 'up' || v === 'down' ? v : null) as BestDir
  await save(cat)
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>品类模板</h1>
      <p class="sub">选一个品类编辑它的参数分组；单位、最优方向都可以改</p>
    </div>
    <div class="head-actions">
      <input v-model="newName" class="input" style="width: 180px" placeholder="新品类名称" @keydown.enter="addCategory" />
      <button class="btn sm primary" @click="addCategory">＋ 新建品类</button>
    </div>
  </div>

  <div class="cat-tabs">
    <button
      v-for="c in categories"
      :key="c.id"
      class="cat-tab"
      :class="{ on: activeId === c.id }"
      @click="activeId = c.id"
    >
      {{ c.name }}
    </button>
  </div>

  <div v-if="activeCategory" class="cat-card">
    <div class="cat-head">
      <input
        v-model="activeCategory.name"
        class="input"
        style="max-width: 200px; height: 30px"
        @change="save(activeCategory)"
      />
      <span class="hint">
        {{ activeCategory.builtin ? '内置品类' : '自定义品类' }}
      </span>
      <button
        v-if="!activeCategory.builtin"
        class="btn sm ghost"
        style="margin-left: auto"
        @click="delCategory(activeCategory)"
      >
        删除品类
      </button>
    </div>

    <div class="cat-body">
      <div v-if="!activeCategory.groups.length" class="hint" style="padding: 10px 0">
        还没有参数分组，点下面「添加分组」开始
      </div>

      <div v-for="g in activeCategory.groups" :key="g.key" class="group-block">
        <div class="group-title">
          <input v-model="g.label" class="input" @change="save(activeCategory)" />
          <button class="btn sm ghost" @click="removeGroup(activeCategory, g)">删除分组</button>
        </div>

        <table v-if="g.fields.length" class="field-table">
          <thead>
            <tr>
              <th style="width: 34%">参数名</th>
              <th style="width: 14%">类型</th>
              <th style="width: 12%">单位</th>
              <th style="width: 18%">最优方向</th>
              <th style="width: 44px">显示</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in g.fields" :key="f.key">
              <td><input v-model="f.label" class="input" @change="save(activeCategory)" /></td>
              <td>
                <select v-model="f.type" class="select" @change="save(activeCategory)">
                  <option value="number">数值</option>
                  <option value="text">文本</option>
                </select>
              </td>
              <td><input v-model="f.unit" class="input" placeholder="可空" @change="save(activeCategory)" /></td>
              <td>
                <select class="select" :value="f.dir ?? ''" @change="onDir(activeCategory, f, $event)">
                  <option value="">不参与比较</option>
                  <option value="up">越大越好</option>
                  <option value="down">越小越好</option>
                </select>
              </td>
              <td>
                <input
                  type="checkbox"
                  :checked="!f.hidden"
                  @change="f.hidden = !($event.target as HTMLInputElement).checked; save(activeCategory)"
                />
              </td>
              <td>
                <button class="btn sm ghost" @click="removeField(activeCategory, g, f)">×</button>
              </td>
            </tr>
          </tbody>
        </table>

        <button class="btn sm ghost" style="margin-top: 8px" @click="addField(activeCategory, g)">
          ＋ 添加参数
        </button>
      </div>

      <button class="btn sm" style="margin-top: 12px" @click="addGroup(activeCategory)">＋ 添加分组</button>
    </div>
  </div>
</template>

<style scoped>
.cat-tabs {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);
}

.cat-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--panel);
  color: var(--text-2);
  font-size: 13px;
  white-space: nowrap;
  transition: all 0.18s ease;
}

.cat-tab:hover {
  border-color: var(--accent-line);
  color: var(--text);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(24, 40, 80, 0.06);
}

.cat-tab.on {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
  box-shadow: 0 4px 12px rgba(47, 107, 237, 0.22);
}
</style>
