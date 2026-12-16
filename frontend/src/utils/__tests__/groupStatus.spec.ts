import { describe, expect, it } from 'vitest'
import type { HealthState, MonitorMatrixBucket } from '@/api/channelMonitorV2'
import { compressBuckets, countStates, healthyShare, overallTone, worseState } from '../groupStatus'

function bucket(i: number, state: HealthState, errorRate = 0, p50: number | null = 800): MonitorMatrixBucket {
  return {
    bucket_start: `2026-12-16T00:${String(i).padStart(2, '0')}:00Z`,
    metrics: { error_rate: errorRate, ttft: { p50_ms: p50 } },
    health: { overall: state }
  } as unknown as MonitorMatrixBucket
}

describe('groupStatus', () => {
  it('worseState 取更差的状态', () => {
    expect(worseState('healthy', 'warning')).toBe('warning')
    expect(worseState('critical', 'healthy')).toBe('critical')
    expect(worseState('unknown', 'healthy')).toBe('healthy')
  })

  it('compressBuckets 不超过最大格数，每格取最差状态并平均有数据的桶', () => {
    const buckets = [
      bucket(0, 'healthy', 0.01, 600),
      bucket(1, 'warning', 0.03, 1000),
      bucket(2, 'unknown', 0, null),
      bucket(3, 'unknown', 0, null)
    ]
    const bars = compressBuckets(buckets, 2)
    expect(bars).toHaveLength(2)
    expect(bars[0].state).toBe('warning')
    expect(bars[0].errorRate).toBeCloseTo(0.02)
    expect(bars[0].ttftMs).toBe(800)
    expect(bars[1].state).toBe('unknown')
    expect(bars[1].errorRate).toBeNull()
    expect(compressBuckets([])).toEqual([])
  })

  it('healthyShare 只算有数据的格子', () => {
    const bars = compressBuckets([bucket(0, 'healthy'), bucket(1, 'critical'), bucket(2, 'unknown')])
    expect(healthyShare(bars)).toBeCloseTo(0.5)
    expect(healthyShare(compressBuckets([bucket(0, 'unknown')]))).toBeNull()
  })

  it('countStates 和 overallTone', () => {
    const c = countStates(['healthy', 'healthy', 'warning', 'unknown'])
    expect(c).toEqual({ healthy: 2, warning: 1, critical: 0, unknown: 1 })
    expect(overallTone(c)).toBe('someWarn')
    expect(overallTone(countStates(['healthy']))).toBe('allGood')
    expect(overallTone(countStates(['critical', 'warning']))).toBe('someBad')
    expect(overallTone(countStates(['unknown']))).toBe('noData')
  })
})
