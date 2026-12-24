<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { db, getSettings } from '@/db'
import type { Category, Product, Settings } from '@/types'
import { compareCategory, compareIds, sellingPoints } from '@/stores/compare'
import { buildCopy } from '@/utils/copywrite'
import { downloadDataUrl, safeName, shoot } from '@/utils/exportImage'
import { toast } from '@/utils/toast'
import { go } from '@/stores/ui'
import ExportSheet from './ExportSheet.vue'

type PageKey = 'cover' | 'table' | 'conclusion'

const platforms = [
  { id: 'xhs', name: '小红书 3:4', w: 1242, h: 1660, pages: ['cover', 'table', 'conclusion'] as PageKey[] },
  { id: 'square', name: '方图 1:1', w: 1080, h: 1080, pages: ['cover', 'table'] as PageKey[] },
  { id: 'bili', name: '横版 16:9', w: 1920, h: 1080, pages: ['cover', 'table'] as PageKey[] },
  { id: 'long', name: '长图 1:2', w: 1080, h: 2160, pages: ['cover', 'table', 'conclusion'] as PageKey[] }
]

const PAGE_LABEL: Record<PageKey, string> = {
  cover: '封面',
  table: '参数表',
  conclusion: '结论'
}

const products = ref<Product[]>([])
const category = ref<Category | null>(null)
const settings = ref<Settings>({ signature: '', showSignature: false, copyStyle: 'xhs' })
const platformId = ref('xhs')
const page = ref<PageKey>('cover')
const exporting = ref(false)
const sheetRef = ref<any>(null)

const platform = computed(() => platforms.find((p) => p.id === platformId.value) || platforms[0])
const pages = computed(() => platform.value.pages)
const maxRows = computed(() => (platformId.value === 'xhs' ? 12 : platformId.value === 'long' ? 16 : 7))
const scale = computed(() => Math.min(1, 520 / platform.value.w, 680 / platform.value.h))

async function load() {
  settings.value = await getSettings()
  if (compareCategory.value) {
    category.value = (await db.categories.get(compareCategory.value)) || null
  } else {
    category.value = null
  }
  if (compareIds.value.length) {
    const rows = await db.products.bulkGet(compareIds.value)
    products.value = rows.filter((p): p is Product => !!p)
  } else {
    products.value = []
  }
}

onMounted(load)

watch(platformId, () => {
  if (!pages.value.includes(page.value)) page.value = pages.value[0]
})

const points = computed(() => sellingPoints(category.value, products.value))

const copyText = computed(() => buildCopy(category.value, products.value, points.value))

function filename(pg: PageKey) {
  const name = products.value.map((p) => p.model).join('-vs-')
  return safeName(`比机林-${name}-${PAGE_LABEL[pg]}-${platform.value.id}`) + '.png'
}

async function waitReady() {
  await nextTick()
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready
  }
  await new Promise((r) => setTimeout(r, 90))
}

async function exportCurrent() {
  const node = sheetRef.value?.$el as HTMLElement | undefined
  if (!node) {
    toast('预览还没准备好')
    return
  }
  exporting.value = true
  try {
    await waitReady()
    const url = await shoot(node, {
      width: platform.value.w,
      height: platform.value.h,
      type: 'png',
      scale: 2
    })
    downloadDataUrl(url, filename(page.value))
    toast('已导出当前页')
  } catch (e) {
    toast('导出失败，请重试')
  } finally {
    exporting.value = false
  }
}

async function exportAll() {
  const node = sheetRef.value?.$el as HTMLElement | undefined
  if (!node) return
  exporting.value = true
  try {
    for (const pg of pages.value) {
      page.value = pg
      await waitReady()
      const url = await shoot(node, {
        width: platform.value.w,
        height: platform.value.h,
        type: 'png',
        scale: 2
      })
      downloadDataUrl(url, filename(pg))
      await new Promise((r) => setTimeout(r, 420))
    }
    toast(`已导出 ${pages.value.length} 张图`)
  } catch (e) {
    toast('导出中断，请重试')
  } finally {
    exporting.value = false
  }
}

async function copyText2() {
  try {
    await navigator.clipboard.writeText(copyText.value)
    toast('文案已复制')
  } catch (e) {
    toast('复制失败，请手动选中')
  }
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>导出中心</h1>
      <p class="sub">把对比台的内容一键排成图片和文案，直接发笔记</p>
    </div>
    <div class="head-actions">
      <button class="btn sm" @click="go('compare')">回对比台</button>
      <button class="btn sm primary" :disabled="!products.length || exporting" @click="exportAll">
        {{ exporting ? '导出中…' : '一键导出全套' }}
      </button>
    </div>
  </div>

  <div v-if="!products.length" class="panel">
    <div class="empty">
      <div class="big">↧</div>
      <div>对比台还没有产品</div>
      <div class="hint">先挑 2~4 款产品，再来导出封面、参数表和结论页</div>
      <div style="margin-top: 18px">
        <button class="btn primary" @click="go('compare')">去对比台</button>
      </div>
    </div>
  </div>

  <div v-else class="export-layout">
    <aside class="export-side">
      <div class="section">
        <div class="section-title">导出尺寸</div>
        <div class="seg" style="flex-direction: column; gap: 3px; background: transparent; padding: 0">
          <button
            v-for="p in platforms"
            :key="p.id"
            :class="{ on: platformId === p.id }"
            style="height: 32px; text-align: left; padding: 0 10px"
            @click="platformId = p.id"
          >
            {{ p.name }} · {{ p.w }}×{{ p.h }}
          </button>
        </div>
      </div>

      <div class="section">
        <div class="section-title">页面</div>
        <div class="seg">
          <button v-for="pg in pages" :key="pg" :class="{ on: page === pg }" @click="page = pg">
            {{ PAGE_LABEL[pg] }}
          </button>
        </div>
      </div>

      <div class="section">
        <div class="section-title">签名</div>
        <p class="hint" style="margin: 0">
          {{ settings.showSignature && settings.signature ? settings.signature : '未开启，去设置里配置' }}
        </p>
      </div>

      <div class="section">
        <button class="btn primary" style="width: 100%" :disabled="exporting" @click="exportCurrent">
          {{ exporting ? '导出中…' : `导出${PAGE_LABEL[page]} PNG` }}
        </button>
      </div>
    </aside>

    <div class="export-stage">
      <div class="panel" style="padding: 14px; width: 100%">
        <div class="preview-frame" style="padding: 10px; background: transparent">
          <div
            :style="{
              width: platform.w * scale + 'px',
              height: platform.h * scale + 'px',
              position: 'relative',
              overflow: 'hidden'
            }"
          >
            <div
              :style="{
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
                position: 'absolute',
                top: 0,
                left: 0
              }"
            >
              <ExportSheet
                :page="page"
                :products="products"
                :category="category"
                :category-name="category ? category.name : '数码'"
                :signature="settings.signature"
                :show-signature="settings.showSignature"
                :max-rows="maxRows"
                :width="platform.w"
                :height="platform.h"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="panel" style="padding: 16px; width: 100%">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px">
          <b style="font-size: 13px">笔记文案（规则模板）</b>
          <button class="btn sm" @click="copyText2">复制文案</button>
        </div>
        <textarea class="textarea" :value="copyText" readonly style="min-height: 190px; font-size: 13px" />
        <p class="hint" style="margin: 8px 0 0">
          文案由参数差异自动拼装，建议发布前按自己的语气润色一遍
        </p>
      </div>
    </div>
  </div>

  <div class="hidden-stage">
    <ExportSheet
      v-if="products.length"
      ref="sheetRef"
      :page="page"
      :products="products"
      :category="category"
      :category-name="category ? category.name : '数码'"
      :signature="settings.signature"
      :show-signature="settings.showSignature"
      :max-rows="maxRows"
      :width="platform.w"
      :height="platform.h"
    />
  </div>
</template>
