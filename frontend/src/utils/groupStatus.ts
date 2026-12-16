// 豪API 二开：分组状态页用到的纯函数（不碰接口，方便测试）
import type { HealthState, MonitorMatrixBucket } from '@/api/channelMonitorV2'

const STATE_RANK: Record<HealthState, number> = { unknown: 0, healthy: 1, warning: 2, critical: 3 }

/** 取更差的那个状态；unknown 只在全都没数据时保留 */
export function worseState(a: HealthState, b: HealthState): HealthState {
  return STATE_RANK[b] > STATE_RANK[a] ? b : a
}

export interface StatusBar {
  start: string
  end: string
  state: HealthState
  /** 这一格里有数据的桶的平均错误率；没有数据时为 null */
  errorRate: number | null
  /** 这一格里有数据的桶的平均首字延迟中位数 */
  ttftMs: number | null
}

/**
 * 把时间桶压成最多 maxBars 格，每格取最差状态。
 * 用户端接口不给请求数，只给比率，所以这里用简单平均。
 */
export function compressBuckets(buckets: MonitorMatrixBucket[], maxBars = 48): StatusBar[] {
  if (!buckets.length) return []
  const size = Math.max(1, Math.ceil(buckets.length / maxBars))
  const bars: StatusBar[] = []
  for (let i = 0; i < buckets.length; i += size) {
    const chunk = buckets.slice(i, i + size)
    let state: HealthState = 'unknown'
    let errSum = 0
    let errN = 0
    let ttftSum = 0
    let ttftN = 0
    for (const b of chunk) {
      const s = b.health?.overall ?? 'unknown'
      state = worseState(state, s)
      if (s !== 'unknown') {
        errSum += b.metrics?.error_rate ?? 0
        errN += 1
        const p50 = b.metrics?.ttft?.p50_ms
        if (p50 != null) {
          ttftSum += p50
          ttftN += 1
        }
      }
    }
    bars.push({
      start: chunk[0].bucket_start,
      end: chunk[chunk.length - 1].bucket_start,
      state,
      errorRate: errN ? errSum / errN : null,
      ttftMs: ttftN ? ttftSum / ttftN : null
    })
  }
  return bars
}

/** 有数据的格子里，状态为正常的占比 */
export function healthyShare(bars: StatusBar[]): number | null {
  const known = bars.filter((b) => b.state !== 'unknown')
  if (!known.length) return null
  return known.filter((b) => b.state === 'healthy').length / known.length
}

export type StateCounts = Record<HealthState, number>

export function countStates(states: HealthState[]): StateCounts {
  const counts: StateCounts = { healthy: 0, warning: 0, critical: 0, unknown: 0 }
  for (const s of states) counts[s] += 1
  return counts
}

/** 整页顶部那句话该用哪种语气 */
export function overallTone(counts: StateCounts): 'allGood' | 'someWarn' | 'someBad' | 'noData' {
  if (counts.critical > 0) return 'someBad'
  if (counts.warning > 0) return 'someWarn'
  if (counts.healthy > 0) return 'allGood'
  return 'noData'
}
