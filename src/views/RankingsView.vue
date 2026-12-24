<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { LAPTOP_CPUS, PHONE_SOCS, scoreOf, type ChipRank } from '@/data/rankings'
import { openRanking, rankTab } from '@/stores/ui'
import { toast } from '@/utils/toast'

type TabKey = 'phone' | 'laptop'

const STORE = 'bj.rankCustom'
const LOG_KEY = 'bj.rankLog'
const custom = ref<Record<TabKey, ChipRank[] | null>>({ phone: null, laptop: null })
const importOpen = ref(false)
const importText = ref('')

interface RankLogEntry {
  t: number
  type: 'sync' | 'import' | 'reset'
  status: 'ok' | 'err' | 'warn'
  msg: string
}

function pushLog(entry: Omit<RankLogEntry, 't'>) {
  try {
    const raw = localStorage.getItem(LOG_KEY)
    const arr: RankLogEntry[] = raw ? JSON.parse(raw) : []
    arr.unshift({ ...entry, t: Date.now() })
    while (arr.length > 30) arr.pop()
    localStorage.setItem(LOG_KEY, JSON.stringify(arr))
  } catch {
    /* 忽略 */
  }
}

function loadCustom() {
  try {
    const raw = localStorage.getItem(STORE)
    if (raw) custom.value = { phone: null, laptop: null, ...JSON.parse(raw) }
  } catch {
    /* 忽略损坏数据 */
  }
}

onMounted(() => {
  loadCustom()
  autoSyncIfNeeded()
})

const base = computed(() => (rankTab.value === 'phone' ? PHONE_SOCS : LAPTOP_CPUS))
const isCustom = computed(() => !!custom.value[rankTab.value as TabKey])

const list = computed<ChipRank[]>(() => {
  const src = custom.value[rankTab.value as TabKey] ?? base.value
  return [...src].sort((a, b) => scoreOf(b) - scoreOf(a))
})

function saveCustom() {
  try {
    localStorage.setItem(STORE, JSON.stringify(custom.value))
  } catch {
    toast('本地存储失败')
  }
}

const syncing = ref(false)
const lastSyncAt = ref(Number(localStorage.getItem('bj.rankSyncedAt') || 0))
const lastSyncText = computed(() =>
  lastSyncAt.value ? new Date(lastSyncAt.value).toLocaleString('zh-CN') : '从未同步'
)

function autoSyncIfNeeded() {
  const url = (localStorage.getItem('bj.syncUrl') || '').trim()
  if (!url) return
  if (Date.now() - lastSyncAt.value > 86400000) syncNow(true)
}

async function syncNow(silent = false) {
  const url = (localStorage.getItem('bj.syncUrl') || '').trim()
  if (!url) {
    if (!silent) toast('请先在设置里填写榜单同步地址')
    pushLog({ type: 'sync', status: 'warn', msg: '未配置远程地址' })
    return
  }
  syncing.value = true
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(String(res.status))
    const data = await res.json()
    const n = applyData(data)
    if (!n) throw new Error('no valid rows')
    saveCustom()
    lastSyncAt.value = Date.now()
    localStorage.setItem('bj.rankSyncedAt', String(lastSyncAt.value))
    pushLog({ type: 'sync', status: 'ok', msg: `同步 ${n} 条数据成功` })
    if (!silent) toast(`已同步 ${n} 条榜单数据`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误'
    pushLog({ type: 'sync', status: 'err', msg: `同步失败：${msg}` })
    if (!silent) toast('同步失败，已保留本地数据')
  } finally {
    syncing.value = false
  }
}

function normalize(arr: unknown[]): ChipRank[] {
  return arr
    .filter((x: any) => x && x.name)
    .map((x: any) => ({
      name: String(x.name),
      node: x.node ? String(x.node) : '—',
      single: Number(x.single) || 0,
      multi: Number(x.multi) || 0,
      device: x.device ? String(x.device) : '—'
    }))
}

function applyData(data: any): number {
  if (Array.isArray(data)) {
    const arr = normalize(data)
    if (!arr.length) return 0
    custom.value[rankTab.value as TabKey] = arr
    return arr.length
  }
  if (data && (Array.isArray(data.phone) || Array.isArray(data.laptop))) {
    let count = 0
    if (Array.isArray(data.phone)) {
      custom.value.phone = normalize(data.phone)
      count += custom.value.phone.length
    }
    if (Array.isArray(data.laptop)) {
      custom.value.laptop = normalize(data.laptop)
      count += custom.value.laptop.length
    }
    return count
  }
  return 0
}

function doImport() {
  let data: any
  try {
    data = JSON.parse(importText.value)
  } catch {
    toast('JSON 格式有误，请检查后重试')
    return
  }

  const count = applyData(data)
  if (!count) {
    toast('格式不支持或没有有效数据')
    return
  }

  saveCustom()
  importOpen.value = false
  importText.value = ''
  toast(`已导入 ${count} 条榜单数据`)
}

function resetCurrent() {
  custom.value[rankTab.value as TabKey] = null
  saveCustom()
  toast('已恢复默认榜单')
}

function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const reader = new FileReader()
  reader.onload = () => {
    importText.value = String(reader.result || '')
  }
  reader.readAsText(f)
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>排行榜</h1>
      <p class="sub">
        按综合分排序{{ isCustom ? '（当前为自定义榜单）' : '，数据为本地参考值' }} · 上次同步 {{ lastSyncText }}
      </p>
    </div>
    <div class="head-actions">
      <button class="btn sm" :class="{ primary: rankTab === 'phone' }" @click="openRanking('phone')">
        手机 Soc
      </button>
      <button class="btn sm" :class="{ primary: rankTab === 'laptop' }" @click="openRanking('laptop')">
        电脑 Soc
      </button>
      <button class="btn sm" :disabled="syncing" @click="syncNow(false)">
        {{ syncing ? '同步中…' : '同步' }}
      </button>
      <button class="btn sm" @click="importOpen = !importOpen">导入榜单</button>
      <button v-if="isCustom" class="btn sm ghost" @click="resetCurrent">恢复默认</button>
    </div>
  </div>

  <div v-if="importOpen" class="panel import-panel">
    <div class="import-head">
      <span>导入榜单数据</span>
      <button class="btn icon" @click="importOpen = false">×</button>
    </div>
    <p class="hint">
      粘贴 JSON：单个榜单传数组，两个榜单一起传对象。字段：name / node / single / multi / device。
    </p>
    <textarea
      v-model="importText"
      class="input import-text"
      rows="8"
      placeholder='[{"name":"骁龙 8 Elite","node":"3nm","single":3000,"multi":9400,"device":"小米 15 Pro"}]'
    ></textarea>
    <div class="import-foot">
      <label class="btn sm file-btn">
        选择文件
        <input type="file" accept=".json,application/json" @change="onFile" />
      </label>
      <span class="hint">导入后仅保存在本机，可随时恢复默认</span>
      <button class="btn sm primary" @click="doImport">导入</button>
    </div>
  </div>

  <div class="panel">
    <table class="rank-table">
      <thead>
        <tr>
          <th style="width: 56px">排名</th>
          <th>处理器</th>
          <th style="width: 72px">制程</th>
          <th style="width: 90px">单核</th>
          <th style="width: 90px">多核</th>
          <th style="width: 90px">综合</th>
          <th style="width: 160px">代表设备</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(c, i) in list" :key="c.name">
          <td>
            <span class="rank-no" :class="'top' + (i + 1)">{{ i + 1 }}</span>
          </td>
          <td class="chip-name">{{ c.name }}</td>
          <td class="muted">{{ c.node }}</td>
          <td>{{ c.single.toLocaleString() }}</td>
          <td>{{ c.multi.toLocaleString() }}</td>
          <td class="score">{{ scoreOf(c).toLocaleString() }}</td>
          <td class="muted">{{ c.device }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.rank-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.rank-table th {
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
  padding: 12px 14px;
  border-bottom: 1px solid var(--line);
}

.rank-table td {
  padding: 11px 14px;
  border-bottom: 1px solid var(--line);
  color: var(--text);
}

.rank-table tbody tr:last-child td {
  border-bottom: 0;
}

.rank-table tbody tr:hover td {
  background: #fbfcfe;
}

.chip-name {
  font-weight: 600;
}

.muted {
  color: var(--muted);
}

.score {
  font-weight: 700;
  color: #c62828;
}

.rank-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: #f1f4f8;
  color: var(--text-2);
  font-size: 11px;
  font-weight: 700;
}

.rank-no.top1 {
  background: #fdecec;
  color: #c62828;
}

.rank-no.top2 {
  background: #fff4e5;
  color: #b26a00;
}

.rank-no.top3 {
  background: #eef4ff;
  color: #2f6bed;
}

.import-panel {
  padding: 16px;
  margin-bottom: 16px;
}

.import-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}

.import-text {
  width: 100%;
  height: auto;
  padding: 10px 12px;
  font-family: Consolas, Monaco, monospace;
  font-size: 12px;
  line-height: 1.6;
  resize: vertical;
}

.import-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.import-foot .hint {
  margin-right: auto;
}

.file-btn {
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.file-btn input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
</style>
