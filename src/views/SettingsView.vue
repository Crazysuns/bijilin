<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { db, getSettings } from '@/db'
import type { Settings } from '@/types'
import { fmtNumber } from '@/utils/format'
import { toast } from '@/utils/toast'

const settings = ref<Settings>({ signature: '', showSignature: false, copyStyle: 'xhs' })
const usage = ref('')
const fileRef = ref<HTMLInputElement | null>(null)
const syncUrl = ref(localStorage.getItem('bj.syncUrl') || '')
const lastSyncAt = ref(Number(localStorage.getItem('bj.rankSyncedAt') || 0))
interface LogItem { t: number; type: string; status: string; msg: string }
const rankLog = ref<LogItem[]>([])

function loadRankLog() {
  try {
    const raw = localStorage.getItem('bj.rankLog')
    rankLog.value = raw ? JSON.parse(raw) : []
  } catch { rankLog.value = [] }
}
loadRankLog()

const lastSyncText = computed(() => {
  if (!lastSyncAt.value) return '从未同步'
  return new Date(lastSyncAt.value).toLocaleString('zh-CN')
})

function saveSyncUrl() {
  const v = syncUrl.value.trim()
  if (v && !/^https?:\/\//i.test(v)) {
    toast('地址需以 http:// 或 https:// 开头')
    return
  }
  localStorage.setItem('bj.syncUrl', v)
  toast(v ? '已保存同步地址' : '已关闭自动同步')
}

function clearSync() {
  syncUrl.value = ''
  localStorage.setItem('bj.syncUrl', '')
  toast('已关闭自动同步')
}

async function load() {
  settings.value = await getSettings()
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate()
      if (est.usage) usage.value = fmtNumber(Math.round((est.usage / 1024 / 1024) * 10) / 10) + ' MB'
    }
  } catch (e) {
    usage.value = ''
  }
}

onMounted(load)

async function saveSettings() {
  const cur = await getSettings()
  if (cur.id !== undefined) {
    await db.settings.update(cur.id, {
      signature: settings.value.signature,
      showSignature: settings.value.showSignature
    })
    settings.value.id = cur.id
  } else {
    await db.settings.add(settings.value)
  }
  toast('设置已保存')
}

function stamp() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
}

async function exportData() {
  const payload = {
    app: 'bijilin',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    categories: await db.categories.toArray(),
    products: await db.products.toArray(),
    comparisons: await db.comparisons.toArray(),
    settings: await db.settings.toArray()
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `比机林备份-${stamp()}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  toast('已导出备份')
}

async function onImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const text = await file.text()
  let data: any
  try {
    data = JSON.parse(text)
  } catch (err) {
    toast('不是有效的 JSON 文件')
    return
  }
  if (!data || !Array.isArray(data.products) || !Array.isArray(data.categories)) {
    toast('备份格式不正确')
    return
  }
  if (!window.confirm('导入会覆盖当前所有数据，确定继续？')) return
  await db.transaction('rw', db.categories, db.products, db.comparisons, db.settings, async () => {
    await db.categories.clear()
    await db.products.clear()
    await db.comparisons.clear()
    await db.settings.clear()
    if (data.categories.length) await db.categories.bulkAdd(data.categories)
    if (data.products.length) await db.products.bulkAdd(data.products)
    if (data.comparisons.length) await db.comparisons.bulkAdd(data.comparisons)
    if (data.settings.length) await db.settings.bulkAdd(data.settings)
  })
  await load()
  toast('导入完成')
}

async function clearAll() {
  if (!window.confirm('清空所有产品与对比记录？建议先导出备份。')) return
  if (!window.confirm('再确认一次：此操作不可撤销。')) return
  await db.products.clear()
  await db.comparisons.clear()
  localStorage.removeItem('bijilin.compare.v1')
  toast('已清空，刷新后生效')
}

async function resetSettings() {
  const cur = await getSettings()
  settings.value = { signature: '', showSignature: false, copyStyle: 'xhs' }
  if (cur.id !== undefined) {
    await db.settings.update(cur.id, { signature: '', showSignature: false })
  }
  toast('已恢复默认设置')
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>设置</h1>
      <p class="sub">数据全部保存在本机，不需要登录</p>
    </div>
  </div>

  <div class="setting-card">
    <h3>导出签名</h3>
    <p class="desc">会显示在导出图片的底部，留空且关闭开关时不显示</p>
    <div class="form-row">
      <div>
        <label class="field-label">签名文字</label>
        <input v-model="settings.signature" class="input" placeholder="如 你的小红书昵称 / 比机林" maxlength="30" />
      </div>
      <div>
        <label class="field-label">显示签名</label>
        <label class="switch" style="height: 34px">
          <input v-model="settings.showSignature" type="checkbox" />
          {{ settings.showSignature ? '导出图会带签名' : '不显示签名' }}
        </label>
      </div>
    </div>
    <div style="margin-top: 14px">
      <button class="btn primary sm" @click="saveSettings">保存设置</button>
      <button class="btn sm ghost" style="margin-left: 8px" @click="resetSettings">恢复默认</button>
    </div>
  </div>

  <div class="setting-card">
    <h3>榜单同步</h3>
    <p class="desc">
      填一个返回 JSON 的地址（如 GitHub Gist raw 地址），启动时每天最多自动拉取一次，排行榜里也能手动同步。
    </p>
    <label class="field-label">JSON 地址</label>
    <input v-model="syncUrl" class="input" placeholder="https://raw.githubusercontent.com/..." />
    <div class="sync-row">
      <button class="btn primary sm" @click="saveSyncUrl">保存</button>
      <button class="btn sm ghost" @click="clearSync">关闭自动同步</button>
      <span class="hint">上次同步：{{ lastSyncText }}</span>
      <button class="btn sm ghost" style="margin-left: auto" @click="loadRankLog">刷新日志</button>
    </div>
    <div v-if="rankLog.length" class="sync-log">
      <div v-for="(l, i) in rankLog" :key="i" class="log-line" :class="l.status">
        <span class="log-time">{{ new Date(l.t).toLocaleTimeString('zh-CN', { hour12: false }) }}</span>
        <span class="log-msg">{{ l.msg }}</span>
      </div>
    </div>
    <div v-else class="hint" style="margin-top: 8px">暂无同步记录</div>
  </div>

  <div class="setting-card">
    <h3>数据备份</h3>
    <p class="desc">
      导出为 JSON 文件，包含品类模板、产品档案和对比记录；换电脑或重装后可导入恢复。
      <span v-if="usage">当前占用约 {{ usage }}</span>
    </p>
    <button class="btn sm" @click="exportData">导出备份</button>
    <button class="btn sm" style="margin-left: 8px" @click="fileRef?.click()">导入备份</button>
    <input ref="fileRef" type="file" accept=".json,application/json" hidden @change="onImportFile" />
  </div>

  <div class="setting-card">
    <h3>危险操作</h3>
    <p class="desc">清空所有产品与对比记录，品类模板会保留</p>
    <button class="btn sm danger" @click="clearAll">清空数据</button>
  </div>

  <div class="setting-card">
    <h3>关于</h3>
    <p class="desc">
      比机林 v1.0.0 · 本地优先的 3C 数码参数对比工具<br />
      参数如镜，优劣自显。数据来源：内置种子数据、TechAPI 开放数据集、手动录入。
    </p>
  </div>
</template>
