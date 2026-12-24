<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  currentView,
  go,
  libraryCategory,
  openLibrary,
  openRanking,
  rankTab,
  type ViewKey
} from '@/stores/ui'
import { toastText } from '@/utils/toast'
import { db } from '@/db'
import type { Category } from '@/types'
import { sortCategories } from '@/utils/categories'
import CompareView from '@/views/CompareView.vue'
import LibraryView from '@/views/LibraryView.vue'
import CategoriesView from '@/views/CategoriesView.vue'
import ExportView from '@/views/ExportView.vue'
import RankingsView from '@/views/RankingsView.vue'
import SettingsView from '@/views/SettingsView.vue'
import QuickSearch from '@/components/QuickSearch.vue'

const searchOpen = ref(false)

function onGlobalKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchOpen.value = !searchOpen.value
  } else if (e.key === 'Escape' && searchOpen.value) {
    searchOpen.value = false
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey))

interface NavItem {
  key: ViewKey
  label: string
  icon: string
  sub?: 'library' | 'ranking'
}

const nav: NavItem[] = [
  { key: 'compare', label: '对比台', icon: '⚖' },
  { key: 'library', label: '产品库', icon: '▦', sub: 'library' },
  { key: 'ranking', label: '排行榜', icon: 'trophy', sub: 'ranking' },
  { key: 'categories', label: '品类模板', icon: '☰' },
  { key: 'export', label: '导出中心', icon: '↧' },
  { key: 'settings', label: '设置', icon: '⚙' }
]

const categories = ref<Category[]>([])
const expanded = ref<Record<string, boolean>>({ library: false, ranking: false })

async function loadCats() {
  categories.value = sortCategories(await db.categories.toArray())
}

loadCats()

const viewComp = computed(() => {
  switch (currentView.value) {
    case 'library':
      return LibraryView
    case 'categories':
      return CategoriesView
    case 'export':
      return ExportView
    case 'ranking':
      return RankingsView
    case 'settings':
      return SettingsView
    default:
      return CompareView
  }
})

function onNav(item: NavItem) {
  if (item.sub) {
    if (!expanded.value[item.key]) {
      expanded.value[item.key] = true
      if (item.key === 'library') {
        openLibrary('all')
        loadCats()
      } else {
        openRanking(rankTab.value)
      }
    } else {
      expanded.value[item.key] = false
    }
    return
  }
  go(item.key)
}

interface SubItem {
  id: string
  label: string
  active: boolean
  run: () => void
}

function subs(key: ViewKey): SubItem[] {
  if (key === 'library') {
    return categories.value.map((c) => ({
      id: c.id,
      label: c.name,
      active: currentView.value === 'library' && libraryCategory.value === c.id,
      run: () => openLibrary(c.id)
    }))
  }
  return [
    {
      id: 'phone',
      label: '手机 Soc',
      active: currentView.value === 'ranking' && rankTab.value === 'phone',
      run: () => openRanking('phone')
    },
    {
      id: 'laptop',
      label: '电脑 Soc',
      active: currentView.value === 'ranking' && rankTab.value === 'laptop',
      run: () => openRanking('laptop')
    }
  ]
}
</script>

<template>
  <div class="app">
    <aside class="sidebar">
      <div class="brand">
        <img class="mark" src="/icon.svg" alt="比机林" />
        <span>比机林</span>
      </div>
      <nav class="nav">
        <template v-for="item in nav" :key="item.key">
          <button
            class="nav-item"
            :class="{ active: currentView === item.key }"
            @click="onNav(item)"
          >
            <span class="ico">
              <svg
                v-if="item.icon === 'trophy'"
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M8 21h8M12 17v4" />
                <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11" />
              </svg>
              <template v-else>{{ item.icon }}</template>
            </span>
            <span class="txt">{{ item.label }}</span>
            <svg
              v-if="item.sub"
              class="arrow"
              :class="{ open: expanded[item.key] }"
              viewBox="0 0 16 16"
              width="12"
              height="12"
              aria-hidden="true"
            >
              <path
                d="M6 3.5 10.5 8 6 12.5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>

          <div v-if="item.sub && expanded[item.key]" class="nav-sub">
            <button
              v-for="s in subs(item.key)"
              :key="s.id"
              class="nav-sub-item"
              :class="{ active: s.active }"
              @click="s.run()"
            >
              {{ s.label }}
            </button>
          </div>
        </template>
      </nav>
      <div class="side-foot">
        <div>v1.0.0 · 本地存储</div>
        <div>参数如镜，优劣自显</div>
      </div>
    </aside>
    <main class="main">
      <component :is="viewComp" />
    </main>
    <div v-if="toastText" class="toast">{{ toastText }}</div>
    <QuickSearch :open="searchOpen" @close="searchOpen = false" />
  </div>
</template>

<style scoped>
.nav-item .ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.nav-item .arrow {
  margin-left: auto;
  padding: 0 2px;
  color: var(--muted);
  transition: transform 0.18s ease;
}

.nav-item .arrow.open {
  transform: rotate(90deg);
}

.nav-sub {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 2px 0 6px 20px;
  padding-left: 10px;
  border-left: 1px solid var(--line);
}

.nav-sub-item {
  height: 30px;
  padding: 0 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--text-2);
  font-size: 12.5px;
  text-align: left;
  transition: background 0.15s, color 0.15s, transform 0.15s;
}

.nav-sub-item:hover {
  background: #f3f5f8;
  color: var(--text);
  transform: translateX(2px);
}

.nav-sub-item.active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}
</style>
