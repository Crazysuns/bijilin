<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { db } from '@/db'
import type { Category, FieldDef, ParamValue, Product } from '@/types'
import { compressImage } from '@/utils/image'
import { toast } from '@/utils/toast'

const props = defineProps<{
  open: boolean
  product: Product | null
  categoryId: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', product: Product): void
}>()

const categories = ref<Category[]>([])
const form = ref({
  categoryId: 'phone',
  brand: '',
  model: '',
  price: '',
  releaseDate: '',
  recommend: '',
  note: '',
  image: ''
})
const raw = ref<Record<string, string>>({})
const fileRef = ref<HTMLInputElement | null>(null)
const busy = ref(false)

const category = computed(() => categories.value.find((c) => c.id === form.value.categoryId) || null)

async function boot() {
  categories.value = await db.categories.toArray()
  const p = props.product
  if (p) {
    form.value = {
      categoryId: p.categoryId,
      brand: p.brand,
      model: p.model,
      price: p.price === null || p.price === undefined ? '' : String(p.price),
      releaseDate: p.releaseDate || '',
      recommend: p.recommend || '',
      note: p.note || '',
      image: p.image || ''
    }
    const r: Record<string, string> = {}
    Object.entries(p.values || {}).forEach(([k, v]) => {
      r[k] = v === null || v === undefined ? '' : String(v)
    })
    raw.value = r
  } else {
    form.value = {
      categoryId: props.categoryId || categories.value[0]?.id || 'phone',
      brand: '',
      model: '',
      price: '',
      releaseDate: '',
      recommend: '',
      note: '',
      image: ''
    }
    raw.value = {}
  }
  ensureKeys()
}

function ensureKeys() {
  const c = category.value
  if (!c) return
  const next = { ...raw.value }
  c.groups.forEach((g) =>
    g.fields.forEach((f) => {
      if (next[f.key] === undefined) next[f.key] = ''
    })
  )
  raw.value = next
}

watch(
  () => props.open,
  (v) => {
    if (v) boot()
  }
)

watch(
  () => form.value.categoryId,
  () => ensureKeys()
)

async function pickImage(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    form.value.image = await compressImage(file)
  } catch (err) {
    toast('图片处理失败')
  }
  input.value = ''
}

function fieldLabel(f: FieldDef) {
  return f.unit ? `${f.label}（${f.unit}）` : f.label
}

async function save() {
  if (!form.value.model.trim()) {
    toast('请填写型号')
    return
  }
  const c = category.value
  if (!c) return
  const values: Record<string, ParamValue> = {}
  c.groups.forEach((g) =>
    g.fields.forEach((f) => {
      const s = (raw.value[f.key] ?? '').trim()
      if (!s) {
        values[f.key] = null
      } else if (f.type === 'number') {
        const n = Number(s)
        values[f.key] = Number.isFinite(n) ? n : null
      } else {
        values[f.key] = s
      }
    })
  )

  const priceNum = form.value.price.trim() === '' ? null : Number(form.value.price)
  const payload: Product = {
    categoryId: form.value.categoryId,
    brand: form.value.brand.trim() || '未填写品牌',
    model: form.value.model.trim(),
    price: priceNum !== null && Number.isFinite(priceNum) ? priceNum : null,
    releaseDate: form.value.releaseDate.trim(),
    recommend: form.value.recommend.trim(),
    note: form.value.note.trim(),
    image: form.value.image || undefined,
    values,
    source: props.product?.source,
    createdAt: props.product?.createdAt ?? Date.now(),
    updatedAt: Date.now()
  }

  busy.value = true
  try {
    if (props.product?.id !== undefined) {
      payload.id = props.product.id
      await db.products.put(payload)
    } else {
      payload.id = (await db.products.add(payload)) as number
    }
    emit('saved', payload)
    toast('已保存')
  } catch (e) {
    toast('保存失败')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="open" class="modal-mask" @click.self="emit('close')">
    <div class="modal">
      <div class="modal-head">
        <span>{{ product ? '编辑产品' : '新建产品' }}</span>
        <button class="btn icon" @click="emit('close')">×</button>
      </div>

      <div class="modal-body">
        <div class="form-row three">
          <div>
            <label class="field-label">品类</label>
            <select v-model="form.categoryId" class="select">
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">品牌</label>
            <input v-model="form.brand" class="input" placeholder="如 Apple / 华为" />
          </div>
          <div>
            <label class="field-label">型号</label>
            <input v-model="form.model" class="input" placeholder="如 iPhone 16 Pro" />
          </div>
        </div>

        <div class="form-row three" style="margin-top: 14px">
          <div>
            <label class="field-label">价格（元）</label>
            <input v-model="form.price" class="input" type="number" placeholder="选填" />
          </div>
          <div>
            <label class="field-label">上市时间</label>
            <input v-model="form.releaseDate" class="input" placeholder="如 2024-09-20" />
          </div>
          <div>
            <label class="field-label">推荐人群</label>
            <input v-model="form.recommend" class="input" placeholder="如 拍照党 / 商务办公" />
          </div>
        </div>

        <div style="margin-top: 16px">
          <label class="field-label">产品图片</label>
          <div class="img-row">
            <div class="img-preview">
              <img v-if="form.image" :src="form.image" alt="" />
              <span v-else>无图</span>
            </div>
            <div class="img-ops">
              <button class="btn sm" @click="fileRef?.click()">上传本地图片</button>
              <button v-if="form.image" class="btn sm ghost" @click="form.image = ''">移除</button>
              <input ref="fileRef" type="file" accept="image/*" hidden @change="pickImage" />
              <input v-model="form.image" class="input" placeholder="或粘贴图片 URL" style="margin-top: 6px" />
            </div>
          </div>
        </div>

        <template v-if="category">
          <div v-for="g in category.groups" :key="g.key" class="param-group">
            <div class="param-group-title">{{ g.label }}</div>
            <div class="param-grid">
              <div v-for="f in g.fields" :key="f.key">
                <label class="field-label">{{ fieldLabel(f) }}</label>
                <input
                  v-if="f.type === 'number'"
                  v-model="raw[f.key]"
                  class="input"
                  type="number"
                  step="any"
                  placeholder="选填"
                />
                <input v-else v-model="raw[f.key]" class="input" placeholder="选填" />
              </div>
            </div>
          </div>

          <div style="margin-top: 16px">
            <label class="field-label">备注</label>
            <textarea v-model="form.note" class="textarea" placeholder="选填，记录你的主观感受" />
          </div>
        </template>
      </div>

      <div class="modal-foot">
        <span class="hint left">留空的参数会显示为「—」，不参与最优比较</span>
        <button class="btn" @click="emit('close')">取消</button>
        <button class="btn primary" :disabled="busy" @click="save">{{ busy ? '保存中…' : '保存' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.img-row {
  display: flex;
  gap: 12px;
}

.img-preview {
  width: 76px;
  height: 76px;
  flex: 0 0 76px;
  border-radius: 9px;
  background: #f2f4f7;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--muted);
  font-size: 12px;
}

.img-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.img-ops {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-content: flex-start;
}

.param-group {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.param-group-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-2);
  margin-bottom: 10px;
}

.param-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 700px) {
  .param-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
