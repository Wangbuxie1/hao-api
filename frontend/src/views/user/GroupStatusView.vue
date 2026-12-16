<template>
  <AppLayout>
    <div class="hao-gs">
      <HaoPageHead :title="t('hao.gs.title')" :sub="t('hao.gs.sub')" flush />

      <!-- 总览：一句话 + 时间范围 + 刷新 -->
      <section class="gs-hero" :class="'tone-' + tone" data-test="gs-hero">
        <div class="gs-hero-main">
          <span class="gs-hero-icon" aria-hidden="true">
            <Icon v-if="tone === 'allGood'" name="checkCircle" size="lg" :stroke-width="2" />
            <Icon v-else-if="tone === 'noData'" name="infoCircle" size="lg" :stroke-width="2" />
            <Icon v-else name="exclamationTriangle" size="lg" :stroke-width="2" />
          </span>
          <div>
            <h2 class="gs-hero-title">{{ heroTitle }}</h2>
            <p class="gs-hero-sub">
              <template v-if="updatedAt">{{ t('hao.gs.updatedAt', { time: updatedAt }) }}</template>
              <template v-if="refreshSeconds"> · {{ t('hao.gs.autoRefresh', { n: refreshSeconds }) }}</template>
            </p>
          </div>
        </div>
        <div class="gs-hero-side">
          <div class="gs-seg" role="tablist">
            <button
              v-for="r in ranges"
              :key="r.value"
              type="button"
              role="tab"
              :aria-selected="range === r.value"
              :class="{ 'is-on': range === r.value }"
              @click="setRange(r.value)"
            >
              {{ r.label }}
            </button>
          </div>
          <button type="button" class="gs-refresh" :disabled="loading" :title="t('common.refresh')" @click="load()">
            <Icon name="refresh" size="sm" :class="{ 'animate-spin': loading }" />
          </button>
        </div>
      </section>

      <!-- 状态计数 + 平台筛选 -->
      <section v-if="rows.length" class="gs-bar">
        <div class="gs-chips">
          <button
            v-for="s in stateFilters"
            :key="s.value"
            type="button"
            class="gs-chip"
            :class="['state-' + s.value, { 'is-on': stateFilter === s.value }]"
            @click="stateFilter = stateFilter === s.value ? 'all' : s.value"
          >
            <i />{{ s.label }} <b>{{ counts[s.value] }}</b>
          </button>
        </div>
        <div class="gs-tools">
          <div v-if="platforms.length > 1" class="gs-seg is-small">
            <button type="button" :class="{ 'is-on': platformFilter === '' }" @click="platformFilter = ''">
              {{ t('hao.gs.allPlatforms') }}
            </button>
            <button
              v-for="p in platforms"
              :key="p"
              type="button"
              :class="{ 'is-on': platformFilter === p }"
              @click="platformFilter = p"
            >
              {{ platformLabel(p) }}
            </button>
          </div>
          <label class="gs-mine">
            <input v-model="onlyMine" type="checkbox" />
            {{ t('hao.gs.onlyMine') }}
          </label>
        </div>
      </section>

      <!-- 分组列表 -->
      <section class="gs-list" data-test="gs-list">
        <div v-if="loading && !rows.length" class="gs-empty">
          <LoadingSpinner />
        </div>
        <div v-else-if="errorText" class="gs-empty">
          <p class="gs-empty-title">{{ errorText }}</p>
          <button type="button" class="gs-retry" @click="load()">{{ t('hao.gs.retry') }}</button>
        </div>
        <div v-else-if="!visibleRows.length" class="gs-empty">
          <p class="gs-empty-title">{{ rows.length ? t('hao.gs.noMatch') : t('hao.gs.noData') }}</p>
          <p v-if="!rows.length" class="gs-empty-sub">{{ t('hao.gs.noDataHint') }}</p>
        </div>

        <article
          v-for="row in visibleRows"
          :key="row.key"
          class="gs-row"
          :class="['state-' + row.state, { 'is-open': openKey === row.key }]"
          data-test="gs-row"
        >
          <button type="button" class="gs-row-head" :aria-expanded="openKey === row.key" @click="toggleRow(row)">
            <span class="gs-dot" :class="'state-' + row.state" />
            <span class="gs-name">
              <PlatformIcon :platform="row.platform as any" size="sm" class="gs-pf" />
              <b>{{ row.name }}</b>
              <em v-if="row.rate != null" class="gs-rate">{{ t('hao.gs.rate', { n: formatRateMultiplier(row.rate) }) }}</em>
              <em v-if="row.mine" class="gs-mine-tag">{{ t('hao.gs.mineTag') }}</em>
            </span>
            <span class="gs-state">{{ stateLabel(row.state) }}</span>
            <span class="gs-metrics">
              <span>
                <small>{{ t('hao.gs.success') }}</small>
                <b>{{ row.hasData ? formatMonitorSuccessRateFromError(row.errorRate) : '—' }}</b>
              </span>
              <span>
                <small>{{ t('hao.gs.ttft') }}</small>
                <b>{{ row.hasData ? formatMonitorMs(row.ttftMs) : '—' }}</b>
              </span>
              <span>
                <small>{{ t('hao.gs.cache') }}</small>
                <b>{{ row.hasData && row.cacheRate != null ? formatMonitorPercent(row.cacheRate) : '—' }}</b>
              </span>
              <span>
                <small>{{ t('hao.gs.score') }}</small>
                <b>{{ row.score != null ? Math.round(row.score) : '—' }}</b>
              </span>
            </span>
            <Icon name="chevronDown" size="sm" class="gs-chev" />
          </button>

          <div class="gs-timeline">
            <div class="gs-bars">
              <span
                v-for="(bar, i) in row.bars"
                :key="i"
                class="gs-b"
                :class="'state-' + bar.state"
                :title="barTitle(bar)"
              />
              <span v-if="!row.bars.length" class="gs-bars-empty">{{ t('hao.gs.noBars') }}</span>
            </div>
            <div class="gs-axis">
              <span>{{ rangeStartLabel }}</span>
              <span v-if="row.healthy != null">{{ t('hao.gs.healthyShare', { n: formatMonitorPercent(row.healthy) }) }}</span>
              <span>{{ t('hao.gs.now') }}</span>
            </div>
          </div>

          <!-- 展开：模型明细 + 错误类型 -->
          <div v-if="openKey === row.key" class="gs-detail" data-test="gs-detail">
            <div v-if="detailLoading" class="gs-detail-loading"><LoadingSpinner /></div>
            <template v-else>
              <div class="gs-detail-col">
                <h4>{{ t('hao.gs.models') }}</h4>
                <table v-if="detailModels.length" class="gs-mtable">
                  <thead>
                    <tr>
                      <th>{{ t('hao.gs.model') }}</th>
                      <th>{{ t('hao.gs.success') }}</th>
                      <th>{{ t('hao.gs.ttftP50') }}</th>
                      <th>{{ t('hao.gs.cache') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="m in detailModels" :key="m.model">
                      <td><span class="gs-dot is-sm" :class="'state-' + m.state" />{{ m.model }}</td>
                      <td>{{ m.hasData ? formatMonitorSuccessRateFromError(m.errorRate) : '—' }}</td>
                      <td>{{ m.hasData ? formatMonitorMs(m.ttftMs) : '—' }}</td>
                      <td>{{ m.hasData && m.cacheRate != null ? formatMonitorPercent(m.cacheRate) : '—' }}</td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="gs-muted">{{ t('hao.gs.noModels') }}</p>
              </div>
              <div class="gs-detail-col">
                <h4>{{ t('hao.gs.errors') }}</h4>
                <ul v-if="detailErrors.length" class="gs-errs">
                  <li v-for="e in detailErrors" :key="e.category">
                    <span>{{ errorLabel(e.category) }}</span>
                    <span class="gs-err-track"><i :style="{ width: Math.min(100, e.share * 100) + '%' }" /></span>
                    <b>{{ formatMonitorPercent(e.rate) }}</b>
                  </li>
                </ul>
                <p v-else class="gs-muted">{{ t('hao.gs.noErrors') }}</p>
              </div>
            </template>
          </div>
        </article>
      </section>

      <!-- 说明 -->
      <section v-if="rows.length" class="gs-legend">
        <span><i class="gs-dot state-healthy" />{{ stateLabel('healthy') }}</span>
        <span><i class="gs-dot state-warning" />{{ stateLabel('warning') }}</span>
        <span><i class="gs-dot state-critical" />{{ stateLabel('critical') }}</span>
        <span><i class="gs-dot state-unknown" />{{ stateLabel('unknown') }}</span>
        <p v-if="thresholdText">{{ thresholdText }}</p>
      </section>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppLayout from '@/components/layout/AppLayout.vue'
import HaoPageHead from '@/components/hao/HaoPageHead.vue'
import Icon from '@/components/icons/Icon.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import * as monitorAPI from '@/api/channelMonitorV2'
import type {
  HealthState,
  MonitorFilter,
  MonitorMatrixRow,
  MonitorRange,
  MonitorSnapshot
} from '@/api/channelMonitorV2'
import { userGroupsAPI } from '@/api/groups'
import { extractApiErrorMessage } from '@/utils/apiError'
import { isChannelMonitorV2Mode } from '@/utils/featureFlags'
import { platformLabel } from '@/utils/platformColors'
import {
  formatMonitorMs,
  formatMonitorPercent,
  formatMonitorSuccessRateFromError,
  monitorErrorCategoryLabel
} from '@/features/channel-monitor-v2/monitorFormat'
import { compressBuckets, countStates, healthyShare, overallTone, type StatusBar } from '@/utils/groupStatus'

const { t, te } = useI18n()

interface GroupRow {
  key: string
  groupId: number | null
  name: string
  platform: string
  state: HealthState
  hasData: boolean
  score: number | null
  errorRate: number
  ttftMs: number | null
  cacheRate: number | null
  bars: StatusBar[]
  healthy: number | null
  rate: number | null
  mine: boolean
}

interface ModelRow {
  model: string
  state: HealthState
  hasData: boolean
  errorRate: number
  ttftMs: number | null
  cacheRate: number | null
}

const ranges = computed<Array<{ value: MonitorRange; label: string }>>(() => [
  { value: '90m', label: t('hao.gs.range90m') },
  { value: '24h', label: t('hao.gs.range24h') },
  { value: '7d', label: t('hao.gs.range7d') },
  { value: '30d', label: t('hao.gs.range30d') }
])

const range = ref<MonitorRange>('24h')
const loading = ref(false)
const errorText = ref('')
const snapshot = ref<MonitorSnapshot | null>(null)
const matrixRows = ref<MonitorMatrixRow[]>([])
const knownGroups = ref<Array<{ id: number; name: string; platform?: string }>>([])
const myGroups = ref<Map<number, number>>(new Map())
const myRates = ref<Record<number, number>>({})

const stateFilter = ref<HealthState | 'all'>('all')
const platformFilter = ref('')
const onlyMine = ref(false)

const openKey = ref<string | null>(null)
const detailLoading = ref(false)
const detailModels = ref<ModelRow[]>([])
const detailErrors = ref<Array<{ category: string; rate: number; share: number }>>([])

let timer: ReturnType<typeof setInterval> | null = null
let abort: AbortController | null = null

function baseFilter(): MonitorFilter {
  return { range: range.value, platforms: [], groupIds: [], models: [] }
}

function toRow(item: MonitorMatrixRow): GroupRow {
  const id = item.group_id ?? null
  const bars = compressBuckets(item.buckets || [])
  const known = item.health?.overall ?? 'unknown'
  const userRate = id != null ? myRates.value[id] : undefined
  const groupRate = id != null ? myGroups.value.get(id) : undefined
  return {
    key: `${item.platform}:${id ?? item.group_name ?? ''}`,
    groupId: id,
    name: item.group_name || (id != null ? `#${id}` : platformLabel(item.platform)),
    platform: item.platform,
    state: known,
    hasData: known !== 'unknown',
    score: item.health?.score ?? null,
    errorRate: item.metrics?.error_rate ?? 0,
    ttftMs: item.metrics?.ttft?.p50_ms ?? null,
    cacheRate: item.metrics?.cache_rate ?? null,
    bars,
    healthy: healthyShare(bars),
    rate: userRate ?? groupRate ?? null,
    mine: id != null && myGroups.value.has(id)
  }
}

const rows = computed<GroupRow[]>(() => {
  const list = matrixRows.value.map(toRow)
  // 监控里配置了、但这段时间没有请求的分组，也列出来，标成“数据不足”
  const seen = new Set(list.map((r) => r.groupId).filter((id) => id != null))
  for (const g of knownGroups.value) {
    if (seen.has(g.id)) continue
    list.push({
      key: `${g.platform ?? ''}:${g.id}`,
      groupId: g.id,
      name: g.name,
      platform: g.platform ?? '',
      state: 'unknown',
      hasData: false,
      score: null,
      errorRate: 0,
      ttftMs: null,
      cacheRate: null,
      bars: [],
      healthy: null,
      rate: myRates.value[g.id] ?? myGroups.value.get(g.id) ?? null,
      mine: myGroups.value.has(g.id)
    })
  }
  const order: Record<HealthState, number> = { critical: 0, warning: 1, healthy: 2, unknown: 3 }
  return list.sort((a, b) => order[a.state] - order[b.state] || a.name.localeCompare(b.name))
})

const platforms = computed(() => [...new Set(rows.value.map((r) => r.platform).filter(Boolean))])

const visibleRows = computed(() =>
  rows.value.filter(
    (r) =>
      (stateFilter.value === 'all' || r.state === stateFilter.value) &&
      (!platformFilter.value || r.platform === platformFilter.value) &&
      (!onlyMine.value || r.mine)
  )
)

const counts = computed(() => countStates(rows.value.map((r) => r.state)))
const tone = computed(() => overallTone(counts.value))

const heroTitle = computed(() => {
  const c = counts.value
  switch (tone.value) {
    case 'allGood':
      return t('hao.gs.heroAllGood')
    case 'someWarn':
      return t('hao.gs.heroWarn', { n: c.warning })
    case 'someBad':
      return c.warning
        ? t('hao.gs.heroBadAndWarn', { bad: c.critical, warn: c.warning })
        : t('hao.gs.heroBad', { n: c.critical })
    default:
      return t('hao.gs.heroNoData')
  }
})

const stateFilters = computed<Array<{ value: HealthState; label: string }>>(() => [
  { value: 'healthy', label: stateLabel('healthy') },
  { value: 'warning', label: stateLabel('warning') },
  { value: 'critical', label: stateLabel('critical') },
  { value: 'unknown', label: stateLabel('unknown') }
])

function stateLabel(state: HealthState) {
  switch (state) {
    case 'healthy':
      return t('hao.gs.stateHealthy')
    case 'warning':
      return t('hao.gs.stateWarning')
    case 'critical':
      return t('hao.gs.stateCritical')
    default:
      return t('hao.gs.stateUnknown')
  }
}

const refreshSeconds = computed(() => snapshot.value?.config?.refresh_interval_seconds ?? 60)

const updatedAt = computed(() => {
  const iso = snapshot.value?.coverage?.data_through || snapshot.value?.coverage?.computed_at
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
})

const rangeStartLabel = computed(() => {
  switch (range.value) {
    case '90m':
      return t('hao.gs.ago90m')
    case '7d':
      return t('hao.gs.ago7d')
    case '30d':
      return t('hao.gs.ago30d')
    default:
      return t('hao.gs.ago24h')
  }
})

const thresholdText = computed(() => {
  const th = snapshot.value?.health?.thresholds
  if (!th) return ''
  return t('hao.gs.rule', {
    warn: formatMonitorPercent(th.warning_error_rate),
    bad: formatMonitorPercent(th.critical_error_rate),
    ttftWarn: formatMonitorMs(th.warning_ttft_ms),
    ttftBad: formatMonitorMs(th.critical_ttft_ms)
  })
})

function formatRateMultiplier(value: number) {
  return Number.isInteger(value) ? value.toFixed(1) : String(+value.toFixed(3))
}

function formatBarTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return range.value === '7d' || range.value === '30d'
    ? d.toLocaleString([], { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function barTitle(bar: StatusBar) {
  const parts = [formatBarTime(bar.start), stateLabel(bar.state)]
  if (bar.errorRate != null) parts.push(`${t('hao.gs.success')} ${formatMonitorSuccessRateFromError(bar.errorRate)}`)
  if (bar.ttftMs != null) parts.push(`${t('hao.gs.ttft')} ${formatMonitorMs(bar.ttftMs)}`)
  return parts.join(' · ')
}

function errorLabel(category: string) {
  const key = `channelMonitorV2.errorCategories.${category}`
  return te(key) ? t(key) : monitorErrorCategoryLabel(category)
}

async function loadMine() {
  try {
    const [groups, rates] = await Promise.all([userGroupsAPI.getAvailable(), userGroupsAPI.getUserGroupRates()])
    myGroups.value = new Map(groups.map((g) => [g.id, g.rate_multiplier]))
    myRates.value = rates || {}
  } catch {
    // 拿不到“我的分组”不影响看状态
  }
}

async function load() {
  if (!isChannelMonitorV2Mode()) {
    matrixRows.value = []
    knownGroups.value = []
    return
  }
  abort?.abort()
  abort = new AbortController()
  const signal = abort.signal
  loading.value = true
  errorText.value = ''
  try {
    const filter = baseFilter()
    const [snap, matrix, dims] = await Promise.all([
      monitorAPI.getSnapshot(filter, false, signal),
      monitorAPI.getMatrix(filter, 'platform_group', false, signal),
      monitorAPI.getDimensions(filter, false, signal)
    ])
    snapshot.value = snap
    matrixRows.value = matrix.items || []
    knownGroups.value = dims.groups || []
    scheduleRefresh()
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'CanceledError' || signal.aborted) return
    errorText.value = extractApiErrorMessage(err, t('hao.gs.loadFailed'))
  } finally {
    if (!signal.aborted) loading.value = false
  }
}

async function loadDetail(row: GroupRow) {
  if (row.groupId == null) {
    detailModels.value = []
    detailErrors.value = []
    return
  }
  detailLoading.value = true
  try {
    const filter: MonitorFilter = { ...baseFilter(), platforms: row.platform ? [row.platform] : [], groupIds: [row.groupId] }
    const [models, errors] = await Promise.all([
      monitorAPI.getMatrix(filter, 'platform_group_model', false),
      monitorAPI.getErrors(filter, false)
    ])
    detailModels.value = (models.items || [])
      .filter((m) => m.model)
      .map((m) => ({
        model: m.model as string,
        state: m.health?.overall ?? 'unknown',
        hasData: (m.health?.overall ?? 'unknown') !== 'unknown',
        errorRate: m.metrics?.error_rate ?? 0,
        ttftMs: m.metrics?.ttft?.p50_ms ?? null,
        cacheRate: m.metrics?.cache_rate ?? null
      }))
    const errItems = (errors.items || []).filter((e) => !e.ignored && e.rate > 0)
    const max = Math.max(...errItems.map((e) => e.rate), 0)
    detailErrors.value = errItems
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 6)
      .map((e) => ({ category: e.category, rate: e.rate, share: max ? e.rate / max : 0 }))
  } catch {
    detailModels.value = []
    detailErrors.value = []
  } finally {
    detailLoading.value = false
  }
}

function toggleRow(row: GroupRow) {
  if (openKey.value === row.key) {
    openKey.value = null
    return
  }
  openKey.value = row.key
  void loadDetail(row)
}

function setRange(value: MonitorRange) {
  if (range.value === value) return
  range.value = value
}

function scheduleRefresh() {
  if (timer) clearInterval(timer)
  const seconds = Math.max(30, refreshSeconds.value || 60)
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') void load()
  }, seconds * 1000)
}

watch(range, () => {
  openKey.value = null
  void load()
})

onMounted(() => {
  void loadMine()
  void load()
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  abort?.abort()
})
</script>

<style scoped>
.hao-gs {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* 顶部总览 */
.gs-hero {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 24px;
  border-radius: 22px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
.gs-hero-main {
  display: flex;
  align-items: center;
  gap: 16px;
}
.gs-hero-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  color: #fff;
  background: #a1a1a6;
}
.tone-allGood .gs-hero-icon { background: #34c759; box-shadow: 0 0 0 6px rgba(52, 199, 89, 0.15); }
.tone-someWarn .gs-hero-icon { background: #ff9f0a; box-shadow: 0 0 0 6px rgba(255, 159, 10, 0.15); }
.tone-someBad .gs-hero-icon { background: #ff3b30; box-shadow: 0 0 0 6px rgba(255, 59, 48, 0.15); }
.gs-hero-title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #1d1d1f;
}
.gs-hero-sub {
  margin-top: 2px;
  font-size: 13px;
  color: #6e6e73;
}
.gs-hero-side {
  display: flex;
  align-items: center;
  gap: 10px;
}
.gs-seg {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.06);
}
.gs-seg button {
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #6e6e73;
  white-space: nowrap;
  transition: all 0.2s ease;
}
.gs-seg.is-small button {
  padding: 4px 12px;
  font-size: 12px;
}
.gs-seg button.is-on {
  background: #fff;
  color: #1d1d1f;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}
.gs-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  color: #6e6e73;
  background: rgba(0, 0, 0, 0.05);
}
.gs-refresh:hover {
  color: #0071e3;
}

/* 计数和筛选 */
.gs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.gs-chips,
.gs-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.gs-chip {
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
.gs-chip i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #c7c7cc;
}
.gs-chip.state-healthy i { background: #34c759; }
.gs-chip.state-warning i { background: #ff9f0a; }
.gs-chip.state-critical i { background: #ff3b30; }
.gs-chip b {
  font-weight: 700;
  color: #1d1d1f;
}
.gs-chip.is-on {
  border-color: #0071e3;
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.12);
}
.gs-mine {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #6e6e73;
  cursor: pointer;
}
.gs-mine input {
  width: 16px;
  height: 16px;
  accent-color: #0071e3;
}

/* 列表 */
.gs-list {
  border-radius: 22px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  overflow: hidden;
}
.gs-row {
  padding: 18px 22px 16px;
  border-top: 1px solid #f0f0f2;
  animation: gs-in 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.gs-row:first-of-type {
  border-top: none;
}
@keyframes gs-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
.gs-row-head {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
}
.gs-dot {
  display: inline-block;
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #c7c7cc;
}
.gs-dot.is-sm {
  width: 7px;
  height: 7px;
  margin-right: 8px;
  vertical-align: middle;
}
.gs-dot.state-healthy { background: #34c759; }
.gs-dot.state-warning { background: #ff9f0a; }
.gs-dot.state-critical { background: #ff3b30; }
.gs-row-head > .gs-dot.state-healthy { animation: gs-pulse 2.4s ease-out infinite; }
.gs-row-head > .gs-dot.state-critical { box-shadow: 0 0 0 4px rgba(255, 59, 48, 0.18); }
@keyframes gs-pulse {
  0% { box-shadow: 0 0 0 0 rgba(52, 199, 89, 0.45); }
  70% { box-shadow: 0 0 0 8px rgba(52, 199, 89, 0); }
  100% { box-shadow: 0 0 0 0 rgba(52, 199, 89, 0); }
}
.gs-name {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.gs-name b {
  font-size: 16px;
  font-weight: 700;
  color: #1d1d1f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gs-pf {
  color: #6e6e73;
}
.gs-rate,
.gs-mine-tag {
  flex-shrink: 0;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-style: normal;
  font-weight: 600;
}
.gs-rate {
  color: #6e6e73;
  background: #f2f2f4;
}
.gs-mine-tag {
  color: #0071e3;
  background: #e8f2fd;
}
.gs-state {
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
  color: #6e6e73;
}
.state-healthy > .gs-row-head .gs-state { color: #1a7f37; }
.state-warning > .gs-row-head .gs-state { color: #b25e00; }
.state-critical > .gs-row-head .gs-state { color: #c9302c; }
.gs-metrics {
  display: flex;
  gap: 22px;
  flex-shrink: 0;
}
.gs-metrics > span {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 56px;
}
.gs-metrics small {
  font-size: 11px;
  color: #a1a1a6;
}
.gs-metrics b {
  font-size: 15px;
  font-weight: 700;
  color: #1d1d1f;
  font-variant-numeric: tabular-nums;
}
.gs-chev {
  flex-shrink: 0;
  color: #a1a1a6;
  transition: transform 0.25s ease;
}
.is-open .gs-chev {
  transform: rotate(180deg);
}

.gs-timeline {
  margin-top: 14px;
}
.gs-bars {
  display: flex;
  gap: 3px;
  height: 30px;
}
.gs-b {
  flex: 1;
  min-width: 2px;
  border-radius: 3px;
  background: #e5e5ea;
  transition: transform 0.15s ease, opacity 0.15s ease;
}
.gs-b:hover {
  transform: scaleY(1.15);
  opacity: 0.85;
}
.gs-b.state-healthy { background: #34c759; }
.gs-b.state-warning { background: #ff9f0a; }
.gs-b.state-critical { background: #ff3b30; }
.gs-bars-empty {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 12px;
  color: #a1a1a6;
  background: repeating-linear-gradient(90deg, #f2f2f4 0 6px, #f7f7f9 6px 12px);
}
.gs-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 11px;
  color: #a1a1a6;
}

.gs-detail {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 24px;
  margin-top: 16px;
  padding: 18px;
  border-radius: 16px;
  background: #f5f5f7;
}
.gs-detail-loading {
  grid-column: 1 / -1;
  display: flex;
  justify-content: center;
  padding: 12px;
}
.gs-detail h4 {
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 700;
  color: #1d1d1f;
}
.gs-mtable {
  width: 100%;
  font-size: 13px;
  border-collapse: collapse;
}
.gs-mtable th {
  padding: 0 0 6px;
  font-size: 11px;
  font-weight: 500;
  text-align: right;
  color: #a1a1a6;
}
.gs-mtable th:first-child,
.gs-mtable td:first-child {
  text-align: left;
}
.gs-mtable td {
  padding: 7px 0;
  text-align: right;
  color: #1d1d1f;
  font-variant-numeric: tabular-nums;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
}
.gs-errs {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.gs-errs li {
  display: grid;
  grid-template-columns: 96px 1fr 52px;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: #3a3a3c;
}
.gs-errs b {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.gs-err-track {
  height: 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.06);
  overflow: hidden;
}
.gs-err-track i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: #ff9f0a;
}
.gs-muted {
  font-size: 13px;
  color: #a1a1a6;
}

.gs-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 56px 20px;
  text-align: center;
}
.gs-empty-title {
  font-size: 15px;
  font-weight: 600;
  color: #1d1d1f;
}
.gs-empty-sub {
  max-width: 420px;
  font-size: 13px;
  color: #6e6e73;
}
.gs-retry {
  margin-top: 6px;
  padding: 6px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  background: #0071e3;
}

.gs-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
  padding: 0 4px;
  font-size: 12px;
  color: #6e6e73;
}
.gs-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.gs-legend p {
  flex-basis: 100%;
  color: #a1a1a6;
}

@media (max-width: 900px) {
  .gs-row-head {
    flex-wrap: wrap;
  }
  .gs-metrics {
    order: 5;
    width: 100%;
    justify-content: space-between;
    padding-left: 22px;
  }
  .gs-metrics > span {
    align-items: flex-start;
  }
  .gs-detail {
    grid-template-columns: 1fr;
  }
}
</style>
