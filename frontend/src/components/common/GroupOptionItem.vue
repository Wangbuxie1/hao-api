<template>
  <div class="flex min-w-0 flex-1 items-start justify-between gap-3">
    <!-- Left: name + description -->
    <div
      class="flex min-w-0 flex-1 flex-col items-start"
      :title="description || undefined"
    >
      <!-- Row 1: platform badge (name bold) + 豪API 二开：分组当前状态 -->
      <div class="flex min-w-0 max-w-full items-center gap-2">
        <GroupBadge
          :name="name"
          :platform="platform"
          :subscription-type="subscriptionType"
          :show-rate="false"
          class="groupOptionItemBadge min-w-0"
        />
        <span
          v-if="liveStatus"
          :class="['hao-live', 'is-' + liveStatus.state]"
          :title="liveTitle"
          data-test="group-live-status"
        >
          <i aria-hidden="true" />{{ liveStateLabel(liveStatus.state) }}
        </span>
      </div>
      <!-- 豪API 二开：可用率、缓存命中、首字 + 最近 90 分钟时间线 -->
      <div v-if="liveStatus" class="hao-live-detail" data-test="group-live-detail">
        <div class="hao-live-stats">
          <span>
            <small>{{ t('hao.gs.availability') }}</small>
            <b :class="'is-' + liveStatus.state">{{ availabilityText }}</b>
          </span>
          <span>
            <small>{{ t('hao.gs.cache') }}</small>
            <b>{{ cacheText }}</b>
          </span>
          <span>
            <small>{{ t('hao.gs.ttft') }}</small>
            <b>{{ ttftText }}</b>
          </span>
        </div>
        <div class="hao-live-bars" :title="t('hao.gs.pillBars')">
          <span v-for="(bar, i) in liveStatus.bars" :key="i" :class="'is-' + bar.state" />
          <em v-if="!liveStatus.bars.length">{{ t('hao.gs.noBars') }}</em>
        </div>
      </div>
      <!-- Row 2: description with top spacing -->
      <span
        v-if="description"
        class="mt-1.5 w-full whitespace-pre-line [overflow-wrap:anywhere] text-left text-xs leading-relaxed text-gray-500 dark:text-gray-400 line-clamp-3"
      >
        {{ description }}
      </span>
    </div>

    <!-- Right: rate pill + checkmark (vertically centered to first row) -->
    <div class="flex shrink-0 items-center gap-2 pt-0.5">
      <div class="flex shrink-0 flex-col items-end gap-1">
        <!-- Rate pill (platform color) -->
        <span v-if="rateMultiplier !== undefined" :class="['inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold', ratePillClass]">
          <template v-if="hasCustomRate">
            <span class="mr-1 line-through opacity-50">{{ rateMultiplier }}x</span>
            <span class="font-bold">{{ userRateMultiplier }}x</span>
          </template>
          <template v-else>
            {{ rateMultiplier }}x {{ t('admin.groups.rateLabel') }}
          </template>
        </span>
        <span
          v-if="hasPeakRate"
          class="inline-flex items-center whitespace-nowrap rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300"
          :title="peakRateTitle"
        >
          {{ peakRateText }}
        </span>
      </div>
      <!-- Checkmark -->
      <svg
        v-if="showCheckmark && selected"
        class="h-4 w-4 shrink-0 text-primary-600 dark:text-primary-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        stroke-width="2"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import GroupBadge from './GroupBadge.vue'
import type { SubscriptionType, GroupPlatform } from '@/types'
import type { GroupLiveStatus } from '@/composables/useGroupLiveStatus'
import {
  formatMonitorMs,
  formatMonitorPercent,
  formatMonitorSuccessRateFromError
} from '@/features/channel-monitor-v2/monitorFormat'
import { useAppStore } from '@/stores/app'
import { formatPeakRateWindow, serverTimezoneLabel } from '@/utils/peak-rate'

const { t } = useI18n()

interface Props {
  name: string
  platform: GroupPlatform
  subscriptionType?: SubscriptionType
  rateMultiplier?: number
  userRateMultiplier?: number | null
  peakRateEnabled?: boolean
  peakStart?: string
  peakEnd?: string
  peakRateMultiplier?: number
  description?: string | null
  selected?: boolean
  showCheckmark?: boolean
  /** 豪API 二开：分组最近的状态，不传就不显示 */
  liveStatus?: GroupLiveStatus | null
}

const props = withDefaults(defineProps<Props>(), {
  subscriptionType: 'standard',
  selected: false,
  showCheckmark: true,
  userRateMultiplier: null,
  peakRateEnabled: false,
  liveStatus: null
})

function liveStateLabel(state: GroupLiveStatus['state']) {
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

const hasLiveData = computed(() => Boolean(props.liveStatus && props.liveStatus.state !== 'unknown'))

const availabilityText = computed(() =>
  hasLiveData.value && props.liveStatus?.errorRate != null
    ? formatMonitorSuccessRateFromError(props.liveStatus.errorRate)
    : '—'
)
const cacheText = computed(() =>
  hasLiveData.value && props.liveStatus?.cacheRate != null ? formatMonitorPercent(props.liveStatus.cacheRate) : '—'
)
const ttftText = computed(() => (hasLiveData.value ? formatMonitorMs(props.liveStatus?.ttftMs ?? null) : '—'))

const liveTitle = computed(() => {
  const s = props.liveStatus
  if (!s) return undefined
  if (s.state === 'unknown' || s.errorRate == null) return t('hao.gs.pillNoData')
  return t('hao.gs.pillTitle', {
    state: liveStateLabel(s.state),
    success: formatMonitorSuccessRateFromError(s.errorRate),
    ttft: formatMonitorMs(s.ttftMs)
  })
})

// Whether user has a custom rate different from default
const hasCustomRate = computed(() => {
  return (
    props.userRateMultiplier !== null &&
    props.userRateMultiplier !== undefined &&
    props.rateMultiplier !== undefined &&
    props.userRateMultiplier !== props.rateMultiplier
  )
})

const appStore = useAppStore()

const hasPeakRate = computed(() => {
  return Boolean(props.peakRateEnabled && props.peakStart && props.peakEnd)
})

const peakRateText = computed(() => {
  return formatPeakRateWindow(
    {
      peak_rate_enabled: props.peakRateEnabled,
      peak_start: props.peakStart,
      peak_end: props.peakEnd,
      peak_rate_multiplier: props.peakRateMultiplier
    },
    serverTimezoneLabel(appStore.cachedPublicSettings?.server_utc_offset)
  )
})

const peakRateTitle = computed(() => {
  return t('common.peakRateTooltip', { window: peakRateText.value })
})

// Rate pill color matches platform badge color
const ratePillClass = computed(() => {
  switch (props.platform) {
    case 'anthropic':
      return 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
    case 'openai':
      return 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
    case 'gemini':
      return 'bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-400'
    default: // antigravity and others
      return 'bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400'
  }
})
</script>

<style scoped>
.hao-live {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: #6e6e73;
  background: #f2f2f4;
}
.hao-live i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #c7c7cc;
}
.hao-live.is-healthy { color: #1a7f37; background: #e9f8ee; }
.hao-live.is-healthy i { background: #34c759; }
.hao-live.is-warning { color: #b25e00; background: #fff4e5; }
.hao-live.is-warning i { background: #ff9f0a; }
.hao-live.is-critical { color: #c9302c; background: #ffecea; }
.hao-live.is-critical i { background: #ff3b30; }
.hao-live-detail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  width: 100%;
  margin-top: 8px;
}
.hao-live-stats {
  display: flex;
  gap: 14px;
}
.hao-live-stats span {
  display: flex;
  align-items: baseline;
  gap: 4px;
  white-space: nowrap;
}
.hao-live-stats small {
  font-size: 11px;
  color: #a1a1a6;
}
.hao-live-stats b {
  font-size: 13px;
  font-weight: 700;
  color: #1d1d1f;
  font-variant-numeric: tabular-nums;
}
.hao-live-stats b.is-healthy { color: #1a7f37; }
.hao-live-stats b.is-warning { color: #b25e00; }
.hao-live-stats b.is-critical { color: #c9302c; }
.hao-live-bars {
  display: flex;
  flex: 1;
  gap: 2px;
  min-width: 90px;
  max-width: 160px;
  height: 14px;
}
.hao-live-bars span {
  flex: 1;
  border-radius: 2px;
  background: #e5e5ea;
}
.hao-live-bars span.is-healthy { background: #34c759; }
.hao-live-bars span.is-warning { background: #ff9f0a; }
.hao-live-bars span.is-critical { background: #ff3b30; }
.hao-live-bars em {
  font-size: 11px;
  font-style: normal;
  color: #a1a1a6;
}
:global(html.dark) .hao-live-stats b { color: #f5f5f7; }

/* Bold the group name inside GroupBadge when used in dropdown option */
.groupOptionItemBadge :deep(span.truncate) {
  font-weight: 600;
}
</style>
