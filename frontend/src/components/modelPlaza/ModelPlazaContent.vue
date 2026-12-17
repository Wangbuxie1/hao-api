<template>
  <!-- 豪API 二开：模型广场。默认按模型看（同名模型合成一张卡片），也可以切回原版的按分组价目表 -->
  <div class="hao-plaza">
    <HaoPageHead :title="t('hao.plaza.title')" :sub="t('hao.plaza.sub')" flush />

    <!-- 管理员写的价格说明（Markdown） -->
    <div v-if="descriptionHtml" class="pz-desc" v-html="descriptionHtml"></div>

    <p v-if="!isAuthenticated" class="pz-anon">
      <Icon name="infoCircle" size="xs" />
      {{ t('hao.plaza.anonymous') }}
    </p>

    <!-- 工具条：搜索 + 平台 + 看法 -->
    <section v-if="!loading && !error && groups.length" class="pz-bar">
      <label class="pz-search">
        <Icon name="search" size="sm" class="pz-search-ic" />
        <input v-model="searchQuery" type="text" :placeholder="t('hao.plaza.search')" data-test="plaza-search" />
        <button v-if="searchQuery" type="button" class="pz-search-x" :aria-label="t('common.clear')" @click="searchQuery = ''">
          <Icon name="x" size="xs" />
        </button>
      </label>
      <div class="pz-tools">
        <div v-if="platforms.length > 1" class="pz-seg is-small">
          <button type="button" :class="{ 'is-on': platform === 'all' }" @click="platform = 'all'">
            {{ t('hao.plaza.allPlatforms') }}
          </button>
          <button
            v-for="p in platforms"
            :key="p"
            type="button"
            :class="{ 'is-on': platform === p }"
            @click="platform = p"
          >
            <PlatformIcon :platform="p as GroupPlatform" size="xs" />
            {{ platformLabel(p) }}
          </button>
        </div>
        <div class="pz-seg" role="tablist">
          <button type="button" role="tab" :aria-selected="view === 'model'" :class="{ 'is-on': view === 'model' }" data-test="plaza-view-model" @click="view = 'model'">
            {{ t('hao.plaza.byModel') }}
          </button>
          <button type="button" role="tab" :aria-selected="view === 'group'" :class="{ 'is-on': view === 'group' }" data-test="plaza-view-group" @click="view = 'group'">
            {{ t('hao.plaza.byGroup') }}
          </button>
        </div>
      </div>
    </section>

    <!-- 加载 / 出错 / 空 -->
    <div v-if="loading" class="pz-empty"><LoadingSpinner /></div>
    <div v-else-if="error" class="pz-empty">{{ t('hao.plaza.loadFailed') }}</div>
    <div v-else-if="!groups.length" class="pz-empty">{{ t('hao.plaza.empty') }}</div>

    <!-- 按模型 -->
    <template v-else-if="view === 'model'">
      <div v-if="!modelSections.length" class="pz-empty">{{ t('hao.plaza.noMatch') }}</div>
      <section v-for="s in modelSections" :key="s.platform" class="pz-section" data-test="plaza-model-section">
        <h2 class="pz-section-title">
          <PlatformIcon :platform="s.platform as GroupPlatform" size="sm" />
          {{ platformLabel(s.platform) }}
          <small>{{ t('hao.plaza.modelCount', { n: s.items.length }) }}</small>
        </h2>
        <div class="pz-grid">
          <PlazaModelCard v-for="e in s.items" :key="e.key" :entry="e" @open="openKey = e.key" />
        </div>
      </section>
    </template>

    <!-- 按分组（原版价目表） -->
    <template v-else>
      <div class="pz-chips">
        <button type="button" class="pz-chip" :class="{ 'is-on': groupId === 'all' }" @click="groupId = 'all'">
          {{ t('hao.plaza.allGroups') }}
        </button>
        <button
          v-for="g in groupChips"
          :key="g.id"
          type="button"
          class="pz-chip"
          :class="{ 'is-on': groupId === g.id }"
          @click="groupId = g.id"
        >
          {{ g.name }} <b>{{ formatRate(g.rate) }}x</b>
        </button>
      </div>
      <div v-if="!groupSections.length" class="pz-empty">{{ t('hao.plaza.noMatch') }}</div>
      <div v-else class="pz-groups">
        <PlazaGroupSection v-for="g in groupSections" :key="g.id" :group="g" />
      </div>
    </template>

    <PlazaModelSheet :entry="openEntry" @close="openKey = ''" @show-group="showGroup" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import Icon from '@/components/icons/Icon.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import HaoPageHead from '@/components/hao/HaoPageHead.vue'
import PlazaGroupSection from './PlazaGroupSection.vue'
import PlazaModelCard from './PlazaModelCard.vue'
import PlazaModelSheet from './PlazaModelSheet.vue'
import { platformLabel } from '@/utils/platformColors'
import { buildPlazaCatalog, plazaGroupRate, sortPlazaCatalog } from '@/utils/plazaCatalog'
import type { ModelPlazaGroup, ModelPlazaResponse } from '@/api/modelPlaza'
import type { GroupPlatform } from '@/types'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  response: ModelPlazaResponse | null
  loading: boolean
  error?: boolean
  /** 在后台布局里显示（保留这个参数，和原版调用方式一致）。 */
  embedded?: boolean
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)

const view = ref<'model' | 'group'>('model')
const platform = ref<string>('all')
const groupId = ref<number | 'all'>('all')
const searchQuery = ref('')
const openKey = ref('')

const groups = computed<ModelPlazaGroup[]>(() => props.response?.groups ?? [])

const descriptionHtml = computed(() => {
  const md = props.response?.description?.trim()
  if (!md) return ''
  return DOMPurify.sanitize(marked.parse(md) as string)
})

const platforms = computed(() => [...new Set(groups.value.map((g) => g.platform).filter(Boolean))].sort())

const query = computed(() => searchQuery.value.trim().toLowerCase())

// ---- 按模型 ----
const catalog = computed(() => buildPlazaCatalog(groups.value))

const modelSections = computed(() => {
  const list = catalog.value.filter(
    (e) =>
      (platform.value === 'all' || e.platform === platform.value) &&
      (!query.value || e.name.toLowerCase().includes(query.value))
  )
  const byPlatform = new Map<string, typeof list>()
  for (const e of list) {
    const arr = byPlatform.get(e.platform) ?? []
    arr.push(e)
    byPlatform.set(e.platform, arr)
  }
  return [...byPlatform.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([p, items]) => ({ platform: p, items: sortPlazaCatalog(items) }))
})

const openEntry = computed(() => catalog.value.find((e) => e.key === openKey.value) ?? null)

// ---- 按分组 ----
const groupChips = computed(() =>
  groups.value
    .filter((g) => platform.value === 'all' || g.platform === platform.value)
    .map((g) => ({ id: g.id, name: g.name, rate: plazaGroupRate(g) }))
    .sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name))
)

watch(platform, () => {
  if (groupId.value !== 'all' && !groupChips.value.some((g) => g.id === groupId.value)) groupId.value = 'all'
})

const groupSections = computed(() => {
  let list = groups.value
  if (platform.value !== 'all') list = list.filter((g) => g.platform === platform.value)
  if (groupId.value !== 'all') list = list.filter((g) => g.id === groupId.value)
  if (query.value) {
    list = list
      .map((g) => ({ ...g, models: g.models.filter((m) => m.name.toLowerCase().includes(query.value)) }))
      .filter((g) => g.models.length > 0)
  }
  return [...list].sort((a, b) => plazaGroupRate(a) - plazaGroupRate(b) || a.name.localeCompare(b.name))
})

/** 详情里点“看这个分组的完整价目”：切到按分组并只看这个分组。 */
function showGroup(id: number) {
  openKey.value = ''
  view.value = 'group'
  platform.value = 'all'
  searchQuery.value = ''
  groupId.value = id
}

function formatRate(r: number): string {
  return String(Math.round(r * 1000) / 1000)
}
</script>

<style scoped>
.hao-plaza {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.pz-desc {
  padding: 16px 20px;
  border-radius: 18px;
  background: rgba(0, 113, 227, 0.05);
  border: 1px solid rgba(0, 113, 227, 0.12);
  font-size: 14px;
  line-height: 1.7;
  color: #3a3a3c;
  overflow-wrap: anywhere;
}
.pz-desc :deep(p) { margin: 0 0 6px; }
.pz-desc :deep(p:last-child) { margin-bottom: 0; }
.pz-desc :deep(a) { color: #0071e3; text-decoration: underline; text-underline-offset: 3px; }
.pz-desc :deep(ul) { margin: 0 0 6px; padding-left: 18px; list-style: disc; }
.pz-desc :deep(ol) { margin: 0 0 6px; padding-left: 18px; list-style: decimal; }
.pz-desc :deep(code) { padding: 1px 6px; border-radius: 6px; font-size: 12px; background: rgba(0, 0, 0, 0.05); }
.pz-desc :deep(h1),
.pz-desc :deep(h2),
.pz-desc :deep(h3) { margin: 8px 0 4px; font-weight: 700; color: #1d1d1f; }

.pz-anon {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #8e8e93;
}

/* 工具条 */
.pz-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.pz-search {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 280px;
  max-width: 420px;
}
.pz-search input {
  width: 100%;
  height: 42px;
  padding: 0 38px 0 40px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: #fff;
  font-size: 14px;
  color: #1d1d1f;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.pz-search input:focus {
  border-color: #0071e3;
  box-shadow: 0 0 0 4px rgba(0, 113, 227, 0.12);
}
.pz-search-ic {
  position: absolute;
  left: 15px;
  color: #8e8e93;
  pointer-events: none;
}
.pz-search-x {
  position: absolute;
  right: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  color: #fff;
  background: #c7c7cc;
}
.pz-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.pz-seg {
  display: inline-flex;
  flex-wrap: wrap;
  padding: 3px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.06);
}
.pz-seg button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #6e6e73;
  white-space: nowrap;
  transition: all 0.2s ease;
}
.pz-seg.is-small button {
  padding: 5px 12px;
  font-size: 12px;
}
.pz-seg button.is-on {
  background: #fff;
  color: #1d1d1f;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}

/* 按模型 */
.pz-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.pz-section + .pz-section {
  margin-top: 10px;
}
.pz-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #1d1d1f;
}
.pz-section-title small {
  font-size: 13px;
  font-weight: 500;
  color: #8e8e93;
}
.pz-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

/* 按分组 */
.pz-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pz-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 13px;
  color: #3a3a3c;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.08);
  transition: all 0.2s ease;
}
.pz-chip b {
  font-weight: 700;
  color: #0071e3;
}
.pz-chip.is-on {
  border-color: #0071e3;
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.12);
}
.pz-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.pz-groups > :deep(section) {
  border-radius: 22px;
  border-color: rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.pz-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  padding: 24px;
  border-radius: 22px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  font-size: 14px;
  color: #6e6e73;
  text-align: center;
}
</style>
