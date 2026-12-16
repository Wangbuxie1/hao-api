// 豪API 二开：选分组时显示每个分组最近的状态（数据来自渠道监控新版的用户端接口）
import { ref } from 'vue'
import * as monitorAPI from '@/api/channelMonitorV2'
import type { HealthState, MonitorFilter } from '@/api/channelMonitorV2'
import { isChannelMonitorV2Mode } from '@/utils/featureFlags'
import { compressBuckets, healthyShare, type StatusBar } from '@/utils/groupStatus'

export interface GroupLiveStatus {
  state: HealthState
  /** 失败比例，0-1；数据不足时为 null */
  errorRate: number | null
  /** 首字延迟中位数（毫秒） */
  ttftMs: number | null
  /** 缓存命中率，0-1 */
  cacheRate: number | null
  /** 最近 90 分钟的状态格子（5 分钟一格） */
  bars: StatusBar[]
  /** 有数据的格子里正常的占比 */
  healthyShare: number | null
}

/** 选分组时看的是“现在怎么样”，所以只取最近 90 分钟 */
const LIVE_RANGE = '90m' as const
const STALE_MS = 60_000

export function useGroupLiveStatus() {
  const statusMap = ref<Map<number, GroupLiveStatus>>(new Map())
  let loadedAt = 0
  let inflight: Promise<void> | null = null

  async function fetchStatus() {
    const filter: MonitorFilter = { range: LIVE_RANGE, platforms: [], groupIds: [], models: [] }
    const [matrix, dims] = await Promise.all([
      monitorAPI.getMatrix(filter, 'platform_group', false),
      monitorAPI.getDimensions(filter, false)
    ])
    const next = new Map<number, GroupLiveStatus>()
    // 监控里配置了、但最近没请求的分组标成“数据不足”
    for (const g of dims.groups || []) {
      next.set(g.id, { state: 'unknown', errorRate: null, ttftMs: null, cacheRate: null, bars: [], healthyShare: null })
    }
    for (const row of matrix.items || []) {
      if (row.group_id == null) continue
      const state = row.health?.overall ?? 'unknown'
      const known = state !== 'unknown'
      const bars = compressBuckets(row.buckets || [], 18)
      next.set(row.group_id, {
        state,
        errorRate: known ? row.metrics?.error_rate ?? null : null,
        ttftMs: known ? row.metrics?.ttft?.p50_ms ?? null : null,
        cacheRate: known ? row.metrics?.cache_rate ?? null : null,
        bars,
        healthyShare: healthyShare(bars)
      })
    }
    statusMap.value = next
    loadedAt = Date.now()
  }

  /** 超过一分钟没更新才重新拉；没开渠道监控新版时什么也不做 */
  function refresh(force = false): Promise<void> {
    if (!isChannelMonitorV2Mode()) return Promise.resolve()
    if (!force && Date.now() - loadedAt < STALE_MS) return Promise.resolve()
    if (inflight) return inflight
    inflight = fetchStatus()
      .catch(() => {
        // 拿不到状态不影响选分组，只是不显示状态
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  }

  function statusOf(groupId: number | null | undefined): GroupLiveStatus | null {
    if (groupId == null) return null
    return statusMap.value.get(groupId) ?? null
  }

  return { statusOf, refresh }
}
