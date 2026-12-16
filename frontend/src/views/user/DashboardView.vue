<template>
  <AppLayout>
    <!-- 豪API 二开：用户首页（设计稿 hao/design/dashboard.html） -->
    <div class="hao-dash">
      <div v-if="loading && !stats" class="flex items-center justify-center py-12"><LoadingSpinner /></div>
      <template v-else-if="stats">
        <!-- 问候 -->
        <header class="top rv">
          <h1>{{ greeting }}</h1>
          <p v-if="isNew">{{ t('hao.dash.welcomeNew') }}</p>
          <p v-else-if="todaySaved > 0">
            {{ t('hao.dash.savedA') }}<b class="num saved">{{ money(todaySaved) }}</b>{{ t('hao.dash.savedB') }}
          </p>
          <p v-else>{{ t('hao.dash.keepGoing') }}</p>
        </header>

        <!-- 第一行：黑卡钱包 + 今天 / 新手三步 -->
        <section class="r1">
          <div class="wallet rv">
            <div
              ref="cardEl"
              class="bcard"
              :style="cardStyle"
              @pointermove="tilt"
              @pointerleave="untilt"
            >
              <div class="bc-top">
                <HaoMark class="bc-mark" />
                <span>{{ siteName }}</span>
                <em>BLACK</em>
              </div>
              <div v-if="!isSimple" class="bc-bal">
                {{ t('hao.dash.balance') }}
                <b><HaoCount :value="balance" :decimals="2" prefix="$" /></b>
              </div>
              <div v-else class="bc-bal">
                {{ t('hao.dash.apiKeys') }}
                <b><HaoCount :value="stats.total_api_keys" /></b>
              </div>
              <div class="bc-bot">
                <div>{{ t('hao.dash.keysLine', { total: stats.total_api_keys, active: stats.active_api_keys }) }}</div>
                <span>{{ holder }}</span>
              </div>
            </div>
            <div class="acts" :class="{ one: !walletAction }">
              <router-link v-if="walletAction" :to="walletAction.to" class="btn bp">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h13v4" /><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z" /><circle cx="16" cy="14.5" r="1.2" /></svg>
                {{ walletAction.label }}
              </router-link>
              <router-link to="/keys" class="btn" :class="walletAction ? 'bs' : 'bp'">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                {{ t('hao.dash.createKey') }}
              </router-link>
            </div>
          </div>

          <!-- 新用户：三步开始 -->
          <div v-if="isNew" class="card rv" style="--d: 0.08s">
            <div class="ch">
              <h3>{{ t('hao.dash.onboardTitle') }}</h3>
              <span class="k">{{ t('hao.dash.onboardTime') }}</span>
            </div>
            <div class="steps3">
              <div class="s3 done">
                <div class="s3h"><div class="n">✓</div><b>{{ t('hao.dash.step1') }}</b></div>
                <span>{{ t('hao.dash.step1Done') }}</span>
              </div>
              <div class="s3" :class="{ done: stats.total_api_keys > 0 }">
                <div class="s3h">
                  <div class="n">{{ stats.total_api_keys > 0 ? '✓' : '2' }}</div>
                  <b>{{ t('hao.dash.step2') }}</b>
                </div>
                <span>{{ stats.total_api_keys > 0 ? t('hao.dash.step2Done') : t('hao.dash.step2Desc') }}</span>
                <router-link v-if="stats.total_api_keys === 0" to="/keys" class="btn bp sm">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  {{ t('hao.dash.createKey') }}
                </router-link>
              </div>
              <div class="s3">
                <div class="s3h"><div class="n">3</div><b>{{ t('hao.dash.step3') }}</b></div>
                <div class="code">
                  <span>{{ baseUrl }}</span>
                  <button type="button" @click="copyBaseUrl">{{ copied ? t('hao.dash.copied') : t('hao.dash.copy') }}</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 老用户：今天 -->
          <div v-else class="card today rv" style="--d: 0.08s">
            <div class="ch">
              <h3>{{ t('hao.dash.today') }}</h3>
              <router-link v-if="!isSimple" to="/usage">{{ t('hao.dash.details') }}</router-link>
            </div>
            <div class="big">
              <div>
                <div class="k">{{ t('hao.dash.todayCost') }}</div>
                <div class="v"><HaoCount :value="stats.today_actual_cost" :decimals="moneyDecimals(stats.today_actual_cost)" prefix="$" /></div>
                <div v-if="todaySaved > 0" class="save">{{ t('hao.dash.saveVs', { amount: money(todaySaved) }) }}</div>
              </div>
              <div>
                <div class="k">{{ t('hao.dash.todayRequests') }}</div>
                <div class="v"><HaoCount :value="stats.today_requests" /></div>
                <div class="sv">{{ t('hao.dash.totalTimes', { n: stats.total_requests.toLocaleString() }) }}</div>
              </div>
              <div>
                <div class="k">{{ t('hao.dash.todayTokens') }}</div>
                <div class="v">
                  <HaoCount :value="todayTokens.value" :decimals="todayTokens.decimals" :suffix="todayTokens.unit" />
                </div>
                <div class="sv">{{ t('hao.dash.totalAmount', { n: compact(stats.total_tokens) }) }}</div>
              </div>
            </div>
            <div class="split">
              <div class="bar">
                <i v-for="part in tokenSplit" :key="part.key" :style="{ width: barsReady ? part.pct + '%' : '0', background: part.color }"></i>
              </div>
              <div class="lg">
                <span v-for="part in tokenSplit" :key="part.key" :style="{ '--c': part.color }">{{ part.label }}</span>
              </div>
            </div>
            <div class="mini3">
              <div><b class="num">{{ compact(stats.rpm) }}</b><small>{{ t('hao.dash.rpm') }}</small></div>
              <div><b class="num">{{ compact(stats.tpm) }}</b><small>{{ t('hao.dash.tpm') }}</small></div>
              <div><b class="num">{{ duration(stats.average_duration_ms) }}</b><small>{{ t('hao.dash.avgResponse') }}</small></div>
            </div>
          </div>
        </section>

        <!-- 第二行：用量趋势 + 模型分布 -->
        <section class="r2">
          <div class="card rv" style="--d: 0.05s">
            <div class="ch">
              <h3>{{ t('hao.dash.trend') }}</h3>
              <div class="segs">
                <div class="seg" role="group" :aria-label="t('hao.dash.trend')">
                  <button v-for="m in metrics" :key="m.key" type="button" :class="{ on: metric === m.key }" @click="metric = m.key">{{ m.label }}</button>
                </div>
                <div class="seg" role="group" :aria-label="t('hao.dash.rangeLabel')">
                  <button v-for="r in ranges" :key="r.key" type="button" :class="{ on: range === r.key }" @click="setRange(r.key)">{{ r.label }}</button>
                </div>
              </div>
            </div>
            <div v-if="loadingCharts && !trendPoints.length" class="empty"><LoadingSpinner /></div>
            <HaoTrendChart
              v-else-if="hasTrend"
              :points="trendPoints"
              :format="metricFormat"
              :axis-format="axisFormat"
              :label="t('hao.dash.trend')"
            />
            <div v-else class="empty">
              <HaoMark class="empty-mark" />
              <b>{{ t('hao.dash.emptyTrendTitle') }}</b>
              <span>{{ t('hao.dash.emptyTrendDesc') }}</span>
            </div>
          </div>
          <div class="card rv" style="--d: 0.1s">
            <div class="ch">
              <h3>{{ t('hao.dash.models') }}</h3>
              <span class="k">{{ rangeLabel }}</span>
            </div>
            <div v-if="modelRows.length" class="models">
              <div v-for="row in modelRows" :key="row.name" class="mrow">
                <div class="t">
                  <b :title="row.name">{{ row.name }}</b>
                  <span class="num">{{ money(row.cost) }} · {{ row.pct }}%</span>
                </div>
                <div class="tr"><i :style="{ width: barsReady ? row.pct + '%' : '0', background: row.color }"></i></div>
              </div>
            </div>
            <div v-else class="empty short"><span>{{ t('hao.dash.emptyModels') }}</span></div>
          </div>
        </section>

        <!-- 第三行：各平台 + 累计 -->
        <section v-if="!isNew" class="r3">
          <div v-if="!isSimple && platformCards.length" class="card rv">
            <div class="ch">
              <h3>{{ t('hao.dash.platforms') }}</h3>
              <span class="k">{{ t('hao.dash.today') }}</span>
            </div>
            <div class="plats">
              <div v-for="p in platformCards" :key="p.platform" class="plat">
                <div class="h"><i :style="{ background: p.color }"></i>{{ p.label }}</div>
                <div class="c num">{{ money(p.cost) }}</div>
                <div class="m">{{ t('hao.dash.platformMeta', { req: p.requests.toLocaleString(), tok: compact(p.tokens) }) }}</div>
                <div v-if="p.limit !== null" class="q" :class="{ warn: p.pct >= 80 }">
                  {{ t('hao.dash.quotaDaily', { limit: money(p.limit), pct: p.pct }) }}
                  <div class="tr"><i :style="{ width: barsReady ? Math.min(100, p.pct) + '%' : '0' }"></i></div>
                </div>
                <div v-else class="q muted">{{ t('hao.dash.noQuota') }}</div>
              </div>
            </div>
          </div>
          <div class="card rv" style="--d: 0.06s">
            <div class="ch"><h3>{{ t('hao.dash.cumulative') }}</h3></div>
            <div class="kv">
              <div>
                <span>{{ t('hao.dash.totalCost') }}</span>
                <b class="num">
                  {{ money(stats.total_actual_cost) }}
                  <small v-if="stats.total_cost > stats.total_actual_cost">{{ t('hao.dash.standardPrice', { amount: money(stats.total_cost) }) }}</small>
                </b>
              </div>
              <div><span>{{ t('hao.dash.totalRequests') }}</span><b class="num">{{ t('hao.dash.timesN', { n: stats.total_requests.toLocaleString() }) }}</b></div>
              <div><span>{{ t('hao.dash.totalTokens') }}</span><b class="num">{{ compact(stats.total_tokens) }}</b></div>
              <div><span>{{ t('hao.dash.apiKeys') }}</span><b class="num">{{ t('hao.dash.keysN', { total: stats.total_api_keys, active: stats.active_api_keys }) }}</b></div>
            </div>
          </div>
        </section>

        <!-- 第四行：最近调用 + 快捷入口 -->
        <section class="r4">
          <div v-if="!isNew" class="card rv">
            <div class="ch">
              <h3>{{ t('hao.dash.recent') }}</h3>
              <router-link v-if="!isSimple" to="/usage">{{ t('hao.dash.viewAll') }}</router-link>
            </div>
            <div v-if="loadingUsage && !recentUsage.length" class="empty short"><LoadingSpinner /></div>
            <div v-else-if="recentUsage.length" class="rec">
              <div v-for="log in recentUsage" :key="log.id" class="ri">
                <div class="mk" :style="{ background: modelMark(log.model).color }">{{ modelMark(log.model).letter }}</div>
                <div>
                  <b>{{ log.model }}</b>
                  <small>{{ log.api_key?.name ? log.api_key.name + ' · ' : '' }}{{ formatRelativeTime(log.created_at) }}</small>
                </div>
                <div class="c num">
                  {{ money(log.actual_cost) }}
                  <small>{{ compact(log.input_tokens + log.output_tokens + log.cache_creation_tokens + log.cache_read_tokens) }} Token</small>
                </div>
              </div>
            </div>
            <div v-else class="empty short"><span>{{ t('hao.dash.emptyRecent') }}</span></div>
          </div>
          <div class="card rv" style="--d: 0.06s">
            <div class="ch"><h3>{{ t('hao.dash.quick') }}</h3></div>
            <div class="qa">
              <router-link v-for="q in quickLinks" :key="q.to" :to="q.to">
                <span class="ic" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path v-for="(d, i) in q.icon" :key="i" :d="d" /></svg>
                </span>
                <span><b>{{ q.title }}</b><small>{{ q.desc }}</small></span>
              </router-link>
            </div>
          </div>
        </section>
      </template>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores'
import { usageAPI, type UserDashboardStats as UserStatsType } from '@/api/usage'
import AppLayout from '@/components/layout/AppLayout.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import HaoMark from '@/components/hao/HaoMark.vue'
import HaoCount from '@/components/hao/HaoCount.vue'
import HaoTrendChart from '@/components/hao/dashboard/HaoTrendChart.vue'
import type { UsageLog, TrendDataPoint, ModelStat, PlatformQuotaItem } from '@/types'
import { getMyPlatformQuotas } from '@/api/user'
import { formatDateLocalInput, formatRelativeTime } from '@/utils/format'
import { FeatureFlags, isFeatureFlagEnabled } from '@/utils/featureFlags'
import { useBatchImageAccess } from '@/composables/useBatchImageAccess'

type Metric = 'tokens' | 'requests' | 'cost'
type RangeKey = 1 | 7 | 30

const { t } = useI18n()
const authStore = useAuthStore()
const appStore = useAppStore()
const { canUseBatchImage, refreshBatchImageAccess } = useBatchImageAccess()

const user = computed(() => authStore.user)
const isSimple = computed(() => authStore.isSimpleMode)
const siteName = computed(() => appStore.siteName || 'Sub2API')

const stats = ref<UserStatsType | null>(null)
const loading = ref(false)
const loadingUsage = ref(false)
const loadingCharts = ref(false)
const trendData = ref<TrendDataPoint[]>([])
const modelStats = ref<ModelStat[]>([])
const recentUsage = ref<UsageLog[]>([])
const platformQuotas = ref<PlatformQuotaItem[] | null>(null)
const barsReady = ref(false)

// ==================== 数据加载（接口和原版一样） ====================

const metric = ref<Metric>('tokens')
const range = ref<RangeKey>(7)

function rangeDates(days: RangeKey) {
  const end = new Date()
  const start = new Date(Date.now() - (days - 1) * 86400000)
  return {
    start_date: formatDateLocalInput(start),
    end_date: formatDateLocalInput(end),
    granularity: (days === 1 ? 'hour' : 'day') as 'hour' | 'day'
  }
}

const loadStats = async () => {
  loading.value = true
  try {
    await authStore.refreshUser()
    stats.value = await usageAPI.getDashboardStats()
  } catch (error) {
    console.error('Failed to load dashboard stats:', error)
  } finally {
    loading.value = false
  }
}

const loadCharts = async () => {
  loadingCharts.value = true
  const { start_date, end_date, granularity } = rangeDates(range.value)
  try {
    const [trend, models] = await Promise.all([
      usageAPI.getDashboardTrend({ start_date, end_date, granularity }),
      usageAPI.getDashboardModels({ start_date, end_date })
    ])
    trendData.value = trend.trend || []
    modelStats.value = models.models || []
  } catch (error) {
    console.error('Failed to load charts:', error)
  } finally {
    loadingCharts.value = false
  }
}

const loadRecent = async () => {
  loadingUsage.value = true
  const { start_date, end_date } = rangeDates(7)
  try {
    const res = await usageAPI.getByDateRange(start_date, end_date)
    recentUsage.value = res.items.slice(0, 5)
  } catch (error) {
    console.error('Failed to load recent usage:', error)
  } finally {
    loadingUsage.value = false
  }
}

const loadPlatformQuotas = async () => {
  try {
    const data = await getMyPlatformQuotas()
    platformQuotas.value = data.platform_quotas ?? []
  } catch (error) {
    console.warn('Failed to load platform quotas:', error)
    platformQuotas.value = []
  }
}

function setRange(key: RangeKey): void {
  if (range.value === key) return
  range.value = key
  void loadCharts()
}

// ==================== 格式化 ====================

function moneyDecimals(value: number): number {
  return Math.abs(value) >= 1 || value === 0 ? 2 : 4
}
function money(value: number): string {
  return '$' + (value || 0).toFixed(moneyDecimals(value || 0))
}
function compact(value: number): string {
  const n = value || 0
  const abs = Math.abs(n)
  if (abs >= 1e9) return (n / 1e9).toFixed(2) + 'B'
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(Math.round(n))
}
function splitCompact(value: number): { value: number; decimals: number; unit: string } {
  const n = value || 0
  if (n >= 1e9) return { value: n / 1e9, decimals: 2, unit: 'B' }
  if (n >= 1e6) return { value: n / 1e6, decimals: 2, unit: 'M' }
  if (n >= 1e3) return { value: n / 1e3, decimals: 1, unit: 'K' }
  return { value: n, decimals: 0, unit: '' }
}
function duration(ms: number): string {
  const n = ms || 0
  return n >= 1000 ? (n / 1000).toFixed(2) + 's' : Math.round(n) + 'ms'
}

// ==================== 顶部和黑卡 ====================

const greeting = computed(() => {
  const name = user.value?.username || t('hao.dash.friend')
  const h = new Date().getHours()
  if (h < 5) return t('hao.dash.greetNight', { name })
  if (h < 11) return t('hao.dash.greetMorning', { name })
  if (h < 13) return t('hao.dash.greetNoon', { name })
  if (h < 18) return t('hao.dash.greetAfternoon', { name })
  return t('hao.dash.greetEvening', { name })
})

const isNew = computed(() => (stats.value?.total_requests ?? 0) === 0)
const balance = computed(() => user.value?.balance || 0)
const todaySaved = computed(() => {
  const s = stats.value
  if (!s) return 0
  const diff = (s.today_cost || 0) - (s.today_actual_cost || 0)
  return diff > 0.00005 ? diff : 0
})
const holder = computed(() => {
  const raw = user.value?.username || user.value?.email?.split('@')[0] || ''
  return raw.toUpperCase().slice(0, 18)
})

const walletAction = computed(() => {
  if (isSimple.value) return null
  if (isFeatureFlagEnabled(FeatureFlags.payment)) return { to: '/purchase', label: t('hao.dash.recharge') }
  return { to: '/redeem', label: t('hao.dash.redeem') }
})

const cardEl = ref<HTMLElement | null>(null)
const cardStyle = ref<Record<string, string>>({})
const canTilt =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(hover: hover)').matches === true &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true

function tilt(event: PointerEvent): void {
  if (!canTilt || !cardEl.value) return
  const r = cardEl.value.getBoundingClientRect()
  const x = (event.clientX - r.left) / r.width
  const y = (event.clientY - r.top) / r.height
  cardStyle.value = {
    transition: 'transform .15s ease-out',
    '--ry': `${((x - 0.5) * 12).toFixed(2)}deg`,
    '--rx': `${((0.5 - y) * 9).toFixed(2)}deg`,
    '--mx': `${(x * 100).toFixed(1)}%`,
    '--my': `${(y * 100).toFixed(1)}%`
  }
}
function untilt(): void {
  cardStyle.value = {}
}

// ==================== 新手三步 ====================

const baseUrl = computed(() => {
  const configured = (appStore.apiBaseUrl || '').trim()
  if (configured) return configured
  return typeof window !== 'undefined' ? window.location.origin : ''
})
const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null
async function copyBaseUrl(): Promise<void> {
  try {
    await navigator.clipboard?.writeText(baseUrl.value)
  } catch {
    // 复制失败时不打扰用户，地址就在旁边
  }
  copied.value = true
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => (copied.value = false), 1500)
}

// ==================== 今天 ====================

const todayTokens = computed(() => splitCompact(stats.value?.today_tokens || 0))
const tokenSplit = computed(() => {
  const s = stats.value
  const input = s?.today_input_tokens || 0
  const output = s?.today_output_tokens || 0
  const cache = (s?.today_cache_creation_tokens || 0) + (s?.today_cache_read_tokens || 0)
  const total = input + output + cache || 1
  return [
    { key: 'in', color: '#0071e3', pct: (input / total) * 100, label: t('hao.dash.input', { n: compact(input) }) },
    { key: 'out', color: '#64d2ff', pct: (output / total) * 100, label: t('hao.dash.output', { n: compact(output) }) },
    { key: 'cache', color: '#c7c7cc', pct: (cache / total) * 100, label: t('hao.dash.cache', { n: compact(cache) }) }
  ]
})

// ==================== 趋势和模型 ====================

const metrics = computed(() => [
  { key: 'tokens' as Metric, label: t('hao.dash.metricTokens') },
  { key: 'requests' as Metric, label: t('hao.dash.metricRequests') },
  { key: 'cost' as Metric, label: t('hao.dash.metricCost') }
])
const ranges = computed(() => [
  { key: 1 as RangeKey, label: t('hao.dash.range1') },
  { key: 7 as RangeKey, label: t('hao.dash.range7') },
  { key: 30 as RangeKey, label: t('hao.dash.range30') }
])
const rangeLabel = computed(() => ranges.value.find((r) => r.key === range.value)?.label ?? '')

function pointLabel(date: string): string {
  const s = String(date || '')
  if (s.includes(' ')) return s.split(' ')[1].slice(0, 5)
  if (s.includes('T')) return s.split('T')[1].slice(0, 5)
  return s.length >= 10 ? s.slice(5, 10) : s
}

const trendPoints = computed(() =>
  trendData.value.map((p) => ({
    label: pointLabel(p.date),
    value: metric.value === 'tokens' ? p.total_tokens : metric.value === 'requests' ? p.requests : p.actual_cost
  }))
)
const hasTrend = computed(() => trendPoints.value.some((p) => p.value > 0))

const metricFormat = computed(() => {
  if (metric.value === 'tokens') return (v: number) => compact(v) + ' Token'
  if (metric.value === 'requests') return (v: number) => t('hao.dash.timesN', { n: Math.round(v).toLocaleString() })
  return (v: number) => money(v)
})
const axisFormat = computed(() => {
  if (metric.value === 'cost') return (v: number) => '$' + (v >= 10 ? v.toFixed(0) : v.toFixed(2))
  return (v: number) => compact(v)
})

const MODEL_COLORS = ['#0071e3', '#64d2ff', '#5e5ce6', '#30d158', '#ff9f0a']
const modelRows = computed(() => {
  const list = [...modelStats.value].sort((a, b) => b.total_tokens - a.total_tokens)
  const total = list.reduce((sum, m) => sum + (m.total_tokens || 0), 0)
  if (!total) return []
  const top = list.slice(0, 4)
  const rest = list.slice(4)
  const rows = top.map((m, i) => ({
    name: m.model,
    cost: m.actual_cost || 0,
    tokens: m.total_tokens || 0,
    color: MODEL_COLORS[i]
  }))
  if (rest.length) {
    rows.push({
      name: t('hao.dash.other'),
      cost: rest.reduce((s, m) => s + (m.actual_cost || 0), 0),
      tokens: rest.reduce((s, m) => s + (m.total_tokens || 0), 0),
      color: '#c7c7cc'
    })
  }
  return rows.map((r) => ({ ...r, pct: Math.max(1, Math.round((r.tokens / total) * 100)) }))
})

// ==================== 各平台 ====================

const PLATFORMS: Record<string, { label: string; color: string }> = {
  anthropic: { label: 'Claude', color: '#d97757' },
  openai: { label: 'OpenAI', color: '#10a37f' },
  gemini: { label: 'Gemini', color: '#4285f4' },
  antigravity: { label: 'Antigravity', color: '#5e5ce6' },
  grok: { label: 'Grok', color: '#1d1d1f' },
  kimi: { label: 'Kimi', color: '#2f6bff' },
  zhipu: { label: 'Zhipu GLM', color: '#3859ff' },
  deepseek: { label: 'DeepSeek', color: '#4d6bfe' },
  minimax: { label: 'MiniMax', color: '#e5484d' },
  typesafe: { label: 'TypeSafe / Jev', color: '#8e8e93' }
}
const PLATFORM_ORDER = ['anthropic', 'openai', 'gemini', 'antigravity', 'grok', 'typesafe']

const platformCards = computed(() => {
  const byPlat = new Map((stats.value?.by_platform ?? []).map((p) => [p.platform, p]))
  const byQuota = new Map((platformQuotas.value ?? []).map((q) => [q.platform as string, q]))
  const names = new Set<string>([...byPlat.keys()])
  for (const [p, q] of byQuota) {
    if (q.daily_limit_usd !== null || q.weekly_limit_usd !== null || q.monthly_limit_usd !== null) names.add(p)
  }
  return [...names]
    .map((platform) => {
      const s = byPlat.get(platform)
      const q = byQuota.get(platform)
      const limit = q?.daily_limit_usd ?? null
      const used = q?.daily_usage_usd ?? 0
      return {
        platform,
        label: PLATFORMS[platform]?.label ?? platform,
        color: PLATFORMS[platform]?.color ?? '#8e8e93',
        cost: s?.today_actual_cost ?? 0,
        requests: s?.today_requests ?? 0,
        tokens: s?.today_tokens ?? 0,
        limit,
        pct: limit && limit > 0 ? Math.round((used / limit) * 100) : 0
      }
    })
    .filter((c) => c.requests > 0 || c.limit !== null)
    .sort((a, b) => {
      const ai = PLATFORM_ORDER.indexOf(a.platform)
      const bi = PLATFORM_ORDER.indexOf(b.platform)
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi)
    })
})

// ==================== 最近调用和快捷入口 ====================

function modelMark(model: string): { letter: string; color: string } {
  const m = (model || '').toLowerCase()
  if (m.includes('claude')) return { letter: 'C', color: '#d97757' }
  if (m.includes('gemini')) return { letter: 'G', color: '#4285f4' }
  if (m.includes('gpt') || /^o\d/.test(m) || m.includes('codex')) return { letter: 'O', color: '#10a37f' }
  if (m.includes('grok')) return { letter: 'X', color: '#1d1d1f' }
  return { letter: (model || '?').charAt(0).toUpperCase(), color: '#0071e3' }
}

const ICONS = {
  redeem: ['M3 8h18v13H3z', 'M12 8v13M3 12h18', 'M12 8c-2-4-6-4-6-1.5S9 8 12 8Zm0 0c2-4 6-4 6-1.5S15 8 12 8Z'],
  usage: ['M4 20V10M10 20V4M16 20v-7M22 20H2'],
  batch: ['M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z', 'm21 16-5-5-9 9', 'M9 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  affiliate: ['M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z', 'M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5', 'M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .8 3.2 2.6 3.6 5.2'],
  keys: ['M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', 'M11 12 20 3M16 7l3 3M14 9l2 2']
}

const quickLinks = computed(() => {
  const links: { to: string; title: string; desc: string; icon: string[] }[] = []
  if (isSimple.value) {
    links.push({ to: '/keys', title: t('hao.dash.qKeys'), desc: t('hao.dash.qKeysDesc'), icon: ICONS.keys })
    return links
  }
  links.push({ to: '/redeem', title: t('hao.dash.qRedeem'), desc: t('hao.dash.qRedeemDesc'), icon: ICONS.redeem })
  links.push({ to: '/usage', title: t('hao.dash.qUsage'), desc: t('hao.dash.qUsageDesc'), icon: ICONS.usage })
  if (canUseBatchImage.value) {
    links.push({ to: '/batch-image', title: t('hao.dash.qBatch'), desc: t('hao.dash.qBatchDesc'), icon: ICONS.batch })
  }
  if (isFeatureFlagEnabled(FeatureFlags.affiliate)) {
    links.push({ to: '/affiliate', title: t('hao.dash.qAffiliate'), desc: t('hao.dash.qAffiliateDesc'), icon: ICONS.affiliate })
  }
  return links
})

// ==================== 生命周期 ====================

let barsTimer: ReturnType<typeof setTimeout> | null = null

const refreshAll = () => {
  void loadStats()
  void loadCharts()
  void loadRecent()
  void loadPlatformQuotas()
}

onMounted(() => {
  refreshAll()
  void refreshBatchImageAccess()
  barsTimer = setTimeout(() => (barsReady.value = true), 350)
})

onBeforeUnmount(() => {
  if (barsTimer) clearTimeout(barsTimer)
  if (copiedTimer) clearTimeout(copiedTimer)
})
</script>

<style scoped>
.hao-dash {
  --card: #fff;
  --bg2: #f5f5f7;
  --ink: #1d1d1f;
  --mute: #6e6e73;
  --mute2: #86868b;
  --line: rgba(0, 0, 0, 0.07);
  --blue: #0071e3;
  --green: #248a3d;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  max-width: 1240px;
  color: var(--ink);
}
:global(html.dark) .hao-dash {
  --card: #1c1c1f;
  --bg2: #2a2a2e;
  --ink: #f5f5f7;
  --mute: #a1a1a6;
  --mute2: #8e8e93;
  --line: rgba(255, 255, 255, 0.08);
  --green: #30d158;
}
.hao-dash * {
  min-width: 0;
}
.num {
  font-variant-numeric: tabular-nums;
}
.hao-dash a {
  color: var(--blue);
}
.hao-dash svg:not(.bc-mark):not(.empty-mark) {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
h1,
h3 {
  margin: 0;
  letter-spacing: -0.02em;
}

/* 问候 */
.top {
  margin-bottom: 24px;
}
.top h1 {
  font-size: clamp(28px, 3vw, 36px);
  font-weight: 800;
}
.top p {
  margin: 4px 0 0;
  font-size: 15px;
  color: var(--mute);
}
.top .saved {
  color: var(--green);
  margin: 0 2px;
}

/* 卡片 */
.card {
  background: var(--card);
  border-radius: 22px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  padding: 22px 24px;
}
.ch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.ch h3 {
  font-size: 18px;
  font-weight: 700;
}
.ch a {
  font-size: 14px;
}
.k {
  font-size: 13px;
  font-weight: 500;
  color: var(--mute);
}
.segs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 9px;
  background: var(--bg2);
}
.seg button {
  border: 0;
  background: none;
  padding: 5px 12px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 500;
  color: var(--mute);
  cursor: pointer;
  transition: background 0.25s, color 0.25s, box-shadow 0.25s;
}
.seg button.on {
  background: var(--card);
  color: var(--ink);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

/* 按钮 */
.btn {
  height: 50px;
  border-radius: 14px;
  border: 0;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: transform 0.3s var(--ease), background 0.2s, box-shadow 0.3s;
}
.btn svg {
  width: 18px;
  height: 18px;
}
.btn:active {
  transform: scale(0.97);
}
.hao-dash .bp {
  background: var(--blue);
  color: #fff;
}
.hao-dash .bp:hover {
  background: #0077ed;
  box-shadow: 0 12px 26px -12px rgba(0, 113, 227, 0.7);
}
.hao-dash .bs {
  background: var(--card);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}
.btn.sm {
  height: 42px;
  font-size: 14px;
  margin-top: auto;
}

/* 第一行 */
.r1,
.r2,
.r3,
.r4 {
  display: grid;
  gap: 20px;
}
.r1 {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
}
.r2,
.r3,
.r4 {
  grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
  margin-top: 20px;
}
.r3 > .card:only-child,
.r4 > .card:only-child {
  grid-column: 1 / -1;
}
.wallet {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.bcard {
  position: relative;
  aspect-ratio: 1.586;
  border-radius: 24px;
  padding: 24px 26px;
  color: #f5f5f7;
  background: radial-gradient(120% 90% at 0% 0%, #3a3a40, transparent 55%),
    linear-gradient(140deg, #202024, #0a0a0b 55%, #18181b);
  box-shadow: 0 40px 70px -40px rgba(0, 20, 60, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transform: perspective(1200px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 0.5s var(--ease);
}
.bcard::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  mix-blend-mode: screen;
  background: radial-gradient(circle at var(--mx, 70%) var(--my, 10%), rgba(255, 255, 255, 0.22), transparent 40%),
    linear-gradient(115deg, transparent 30%, rgba(120, 200, 255, 0.14) 42%, rgba(255, 170, 240, 0.1) 50%, rgba(255, 230, 140, 0.1) 58%, transparent 70%);
  background-size: 100% 100%, 250% 250%;
  background-position: 0 0, var(--mx, 70%) 50%;
}
.bc-top {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
}
.bc-top :deep(svg),
.bc-mark {
  width: 32px;
  height: 32px;
}
.bc-top em {
  margin-left: auto;
  font-style: normal;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.32em;
  color: #c9a96e;
}
.bc-bal {
  margin-top: auto;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #a1a1a6;
}
.bc-bal b {
  display: block;
  margin-top: 6px;
  font-size: clamp(34px, 3.6vw, 46px);
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #fff;
}
.bc-bot {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-top: 14px;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: #a1a1a6;
}
.bc-bot span {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  letter-spacing: 0.12em;
  color: #d1d1d6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.acts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.acts.one {
  grid-template-columns: 1fr;
}

/* 今天 */
.today .big {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 6px;
}
.v {
  margin-top: 6px;
  font-size: clamp(28px, 3vw, 40px);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.sv {
  margin-top: 6px;
  font-size: 13px;
  color: var(--mute2);
}
.save {
  display: inline-flex;
  margin-top: 8px;
  padding: 4px 10px;
  border-radius: 980px;
  font-size: 13px;
  font-weight: 600;
  color: var(--green);
  background: rgba(48, 209, 88, 0.12);
}
.split {
  margin-top: 24px;
}
.split .bar {
  display: flex;
  gap: 2px;
  height: 10px;
  overflow: hidden;
  border-radius: 10px;
  background: var(--bg2);
}
.split .bar i,
.tr i {
  display: block;
  height: 100%;
  transition: width 1.4s var(--ease);
}
.split .lg {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--mute);
}
.split .lg span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.split .lg span::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--c);
}
.mini3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}
.mini3 b {
  display: block;
  font-size: 17px;
  font-weight: 700;
}
.mini3 small {
  font-size: 12px;
  color: var(--mute2);
}

/* 新手三步 */
.steps3 {
  display: grid;
  gap: 12px;
}
.s3 {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 20px;
  border-radius: 18px;
  background: var(--bg2);
}
.s3h {
  display: flex;
  align-items: center;
  gap: 12px;
}
.s3 .n {
  flex: none;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--blue);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
}
.s3.done .n {
  background: #30d158;
}
.s3 b {
  font-size: 16px;
}
.s3 > span {
  font-size: 14px;
  color: var(--mute);
}
.code {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 10px 10px 14px;
  border-radius: 12px;
  background: #1d1d1f;
  color: #f5f5f7;
  font: 13px ui-monospace, 'SF Mono', Menlo, monospace;
}
.code span {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.code button {
  border: 0;
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12px;
  color: #fff;
  background: #3a3a3c;
  cursor: pointer;
}

/* 模型、平台、累计 */
.models {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.mrow .t {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 7px;
  font-size: 14px;
}
.mrow .t b {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.mrow .t span {
  flex: none;
  color: var(--mute);
}
.tr {
  height: 8px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--bg2);
}
.tr i {
  border-radius: 8px;
}
.plats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}
.plat {
  padding: 16px;
  border-radius: 16px;
  background: var(--bg2);
}
.plat .h {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
}
.plat .h i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.plat .c {
  margin-top: 10px;
  font-size: 24px;
  line-height: 1.2;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.plat .m {
  margin-top: 2px;
  font-size: 12px;
  color: var(--mute2);
}
.q {
  margin-top: 12px;
  font-size: 12px;
  color: var(--mute);
}
.q.muted {
  color: var(--mute2);
}
.q .tr {
  height: 6px;
  margin-top: 5px;
  background: rgba(120, 120, 128, 0.2);
}
.q .tr i {
  background: var(--blue);
}
.q.warn .tr i {
  background: #ff9f0a;
}
.kv {
  display: flex;
  flex-direction: column;
}
.kv > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
  font-size: 14px;
}
.kv > div:last-child {
  border: 0;
}
.kv span {
  color: var(--mute);
}
.kv b {
  font-weight: 600;
  text-align: right;
}
.kv small {
  display: block;
  font-weight: 400;
  color: var(--mute2);
}

/* 最近调用、快捷入口 */
.rec {
  display: flex;
  flex-direction: column;
}
.ri {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}
.ri:last-child {
  border: 0;
}
.ri .mk {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
}
.ri b {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
}
.ri small {
  display: block;
  font-size: 12px;
  color: var(--mute2);
}
.ri .c {
  text-align: right;
  font-size: 14px;
  font-weight: 600;
}
.ri .c small {
  font-weight: 400;
}
.qa {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hao-dash .qa a {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 14px;
  color: var(--ink);
  transition: background 0.2s;
}
.qa a:hover {
  background: var(--bg2);
}
.qa a::after {
  content: '';
  margin-left: auto;
  width: 7px;
  height: 7px;
  border: solid #c7c7cc;
  border-width: 2px 2px 0 0;
  transform: rotate(45deg);
}
.qa .ic {
  flex: none;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  color: var(--blue);
  background: rgba(0, 113, 227, 0.1);
}
.qa .ic svg {
  width: 19px;
  height: 19px;
}
.qa b {
  display: block;
  font-size: 14px;
}
.qa small {
  font-size: 12px;
  color: var(--mute2);
}

/* 空状态 */
.empty {
  height: 250px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  color: var(--mute);
}
.empty.short {
  height: 180px;
}
.empty b {
  color: var(--ink);
}
.empty-mark {
  width: 64px;
  height: 64px;
}

/* 进场动画 */
.rv {
  animation: hao-rise 0.9s var(--ease) both;
  animation-delay: var(--d, 0s);
}
@keyframes hao-rise {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}

@media (max-width: 1080px) {
  .r1,
  .r2,
  .r3,
  .r4 {
    grid-template-columns: minmax(0, 1fr);
  }
  .wallet {
    max-width: 520px;
  }
}
@media (max-width: 640px) {
  .card {
    padding: 18px;
  }
  .today .big {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .today .big > div:first-child {
    grid-column: 1 / -1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rv {
    animation: none;
  }
  .bcard,
  .split .bar i,
  .tr i {
    transition: none;
  }
}
</style>
