<script setup lang="ts">
import { computed } from 'vue'
import type { Category, Product } from '@/types'
import { bestIndexOf, fmtPrice, fmtValue, isNum } from '@/utils/format'
import { sellingPoints } from '@/stores/compare'
import { placeholderImage, safeImageUrl } from '@/utils/categories'

const props = defineProps<{
  page: 'cover' | 'table' | 'conclusion'
  products: Product[]
  category: Category | null
  categoryName: string
  signature: string
  showSignature: boolean
  maxRows: number
  width: number
  height: number
}>()

const unit = computed(() => props.width / 1242)
const sheetStyle = computed(() => ({
  width: props.width + 'px',
  height: props.height + 'px',
  '--u': String(unit.value)
}))

const models = computed(() => props.products.map((p) => p.model))
const title = computed(() => {
  const m = models.value
  if (m.length === 0) return '产品对比'
  if (m.length === 1) return m[0]
  if (m.length === 2) return `${m[0]} vs ${m[1]}`
  return `${m[0]} vs ${m[1]} 等 ${m.length} 款`
})

const points = computed(() => {
  const list = sellingPoints(props.category, props.products)
  return list.slice(0, 4)
})

const rows = computed(() => {
  const cat = props.category
  const out: { label: string; values: string[]; best: number }[] = []
  if (!cat) return out
  out.push({
    label: '价格',
    values: props.products.map((p) => fmtPrice(p.price)),
    best: -1
  })
  for (const g of cat.groups) {
    for (const f of g.fields.filter((f) => !f.hidden)) {
      const vals = props.products.map((p) => p.values[f.key] ?? null)
      if (vals.every((v) => v === null || v === '')) continue
      const best = bestIndexOf(vals, f)
      out.push({
        label: f.label,
        values: vals.map((v) => fmtValue(v, f)),
        best
      })
      if (out.length >= props.maxRows) return out
    }
  }
  return out
})

function strengths(p: Product) {
  const cat = props.category
  if (!cat) return ''
  const labels: string[] = []
  for (const g of cat.groups) {
    for (const f of g.fields.filter((f) => !f.hidden)) {
      if (!f.dir || f.type !== 'number') continue
      const vals = props.products.map((x) => x.values[f.key] ?? null)
      const nums = vals.filter(isNum)
      if (nums.length < 2) continue
      const max = Math.max(...nums)
      const min = Math.min(...nums)
      if (max === min) continue
      const target = f.dir === 'up' ? max : min
      if (p.values[f.key] === target) labels.push(f.label)
      if (labels.length >= 3) return labels.join('、')
    }
  }
  return labels.join('、')
}

const summary = computed(() => {
  if (!props.products.length) return ''
  const p = props.products[0]
  return p.note || '参数只是参考，手感和使用场景同样重要'
})
</script>

<template>
  <div class="sheet" :class="'page-' + page" :style="sheetStyle">
    <div class="sheet-bar"></div>

    <!-- 封面 -->
    <template v-if="page === 'cover'">
      <div class="cov-top">
        <span class="badge">{{ categoryName }} · 参数对比</span>
      </div>
      <div class="cov-title">{{ title }}</div>
      <div class="cov-sub">选不出来？把参数摆在一起看</div>

      <div class="cov-products">
        <div v-for="p in products" :key="p.id" class="cov-prod">
          <div class="cov-img">
            <img v-if="safeImageUrl(p.image)" :src="safeImageUrl(p.image)" alt="" />
            <img v-else :src="placeholderImage(p.brand, p.categoryId, p.model)" alt="" />
          </div>
          <div class="cov-name">{{ p.model }}</div>
          <div class="cov-price">{{ fmtPrice(p.price) }}</div>
        </div>
      </div>

      <div v-if="points.length" class="cov-points">
        <div v-for="pt in points" :key="pt" class="cov-point">{{ pt }}</div>
      </div>

      <div v-if="showSignature && signature" class="sheet-foot">{{ signature }}</div>
    </template>

    <!-- 参数表 -->
    <template v-else-if="page === 'table'">
      <div class="tab-head">
        <span class="badge">{{ categoryName }} · 参数对比</span>
        <div class="tab-title">{{ title }}</div>
      </div>

      <div class="tab-grid" :style="{ gridTemplateColumns: `1.1fr repeat(${products.length}, 1fr)` }">
        <div class="tcell thead">参数</div>
        <div v-for="p in products" :key="'h' + p.id" class="tcell thead prod">
          {{ p.model }}
        </div>
        <template v-for="row in rows" :key="row.label">
          <div class="tcell label">{{ row.label }}</div>
          <div
            v-for="(v, i) in row.values"
            :key="row.label + i"
            class="tcell"
            :class="{ best: row.best === i }"
          >
            {{ v }}
          </div>
        </template>
      </div>

      <div v-if="showSignature && signature" class="sheet-foot">{{ signature }}</div>
    </template>

    <!-- 结论 -->
    <template v-else>
      <div class="cov-top">
        <span class="badge">怎么选</span>
      </div>
      <div class="cov-title" style="margin-bottom: 10px">选购建议</div>

      <div class="reco-list">
        <div v-for="p in products" :key="p.id" class="reco-item">
          <div class="reco-name">{{ p.model }}</div>
          <div class="reco-text">{{ p.recommend || '综合表现均衡' }}</div>
          <div v-if="strengths(p)" class="reco-strong">优势：{{ strengths(p) }}</div>
        </div>
      </div>

      <div class="reco-summary">{{ summary }}</div>

      <div v-if="showSignature && signature" class="sheet-foot">{{ signature }}</div>
    </template>
  </div>
</template>

<style scoped>
.sheet {
  position: relative;
  background: #ffffff;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: calc(72px * var(--u)) calc(64px * var(--u));
  font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: #15181d;
}

.sheet-bar {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: calc(10px * var(--u));
  background: #2f6bed;
}

.badge {
  display: inline-block;
  padding: calc(7px * var(--u)) calc(16px * var(--u));
  border-radius: calc(30px * var(--u));
  background: #eef3ff;
  color: #2f6bed;
  font-size: calc(21px * var(--u));
  font-weight: 600;
  letter-spacing: calc(1px * var(--u));
}

.cov-top {
  margin-bottom: calc(26px * var(--u));
}

.cov-title {
  font-size: calc(58px * var(--u));
  font-weight: 800;
  line-height: 1.22;
  letter-spacing: calc(-0.5px * var(--u));
}

.cov-sub {
  margin-top: calc(14px * var(--u));
  font-size: calc(25px * var(--u));
  color: #8a9099;
}

.cov-products {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  gap: calc(20px * var(--u));
  margin: calc(46px * var(--u)) 0;
}

.cov-prod {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(12px * var(--u));
}

.cov-img {
  width: calc(190px * var(--u));
  height: calc(190px * var(--u));
  border-radius: calc(24px * var(--u));
  background: #f2f4f8;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c2c8d2;
  font-size: calc(58px * var(--u));
  font-weight: 700;
  overflow: hidden;
}

.cov-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cov-name {
  font-size: calc(25px * var(--u));
  font-weight: 600;
  text-align: center;
  line-height: 1.35;
}

.cov-price {
  font-size: calc(21px * var(--u));
  color: #8a9099;
}

.cov-points {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: calc(13px * var(--u));
  padding: calc(28px * var(--u)) calc(30px * var(--u));
  border-radius: calc(20px * var(--u));
  background: #f7f9fc;
}

.cov-point {
  font-size: calc(24px * var(--u));
  color: #3a4048;
  line-height: 1.45;
}

.tab-head {
  margin-bottom: calc(26px * var(--u));
}

.tab-title {
  margin-top: calc(16px * var(--u));
  font-size: calc(34px * var(--u));
  font-weight: 700;
  line-height: 1.3;
}

.tab-grid {
  display: grid;
  border: calc(1.5px * var(--u)) solid #e6e9ef;
  border-radius: calc(16px * var(--u));
  overflow: hidden;
  background: #fff;
}

.tcell {
  padding: calc(15px * var(--u)) calc(16px * var(--u));
  font-size: calc(23px * var(--u));
  border-bottom: calc(1px * var(--u)) solid #edf0f4;
  border-right: calc(1px * var(--u)) solid #edf0f4;
  line-height: 1.35;
  word-break: break-word;
}

.tcell.thead {
  background: #f7f9fc;
  font-weight: 700;
  color: #3a4048;
  font-size: calc(22px * var(--u));
}

.tcell.thead.prod {
  text-align: center;
}

.tcell.label {
  color: #6b7280;
  background: #fcfcfd;
}

.tcell.best {
  background: #fdeaea;
  color: #c62828;
  font-weight: 700;
}

.reco-list {
  display: flex;
  flex-direction: column;
  gap: calc(18px * var(--u));
  margin-top: calc(20px * var(--u));
}

.reco-item {
  border: calc(1.5px * var(--u)) solid #e6e9ef;
  border-radius: calc(18px * var(--u));
  padding: calc(26px * var(--u)) calc(28px * var(--u));
}

.reco-name {
  font-size: calc(28px * var(--u));
  font-weight: 700;
}

.reco-text {
  margin-top: calc(10px * var(--u));
  font-size: calc(24px * var(--u));
  color: #2f6bed;
  font-weight: 600;
}

.reco-strong {
  margin-top: calc(10px * var(--u));
  font-size: calc(21px * var(--u));
  color: #8a9099;
  line-height: 1.5;
}

.reco-summary {
  margin-top: auto;
  padding-top: calc(24px * var(--u));
  font-size: calc(21px * var(--u));
  color: #9aa1ac;
  line-height: 1.6;
}

.sheet-foot {
  position: absolute;
  left: calc(64px * var(--u));
  bottom: calc(38px * var(--u));
  font-size: calc(18px * var(--u));
  color: #b7bdc7;
  letter-spacing: calc(1px * var(--u));
}
</style>
