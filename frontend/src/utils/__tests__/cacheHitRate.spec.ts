import { describe, expect, it } from 'vitest'
import { cacheHitRate, formatCacheHitRate } from '../cacheHitRate'

describe('cacheHitRate', () => {
  it('按 缓存读取 /(输入+缓存读取+缓存写入) 计算', () => {
    expect(cacheHitRate(2000, 8000, 0)).toBeCloseTo(0.8)
    expect(cacheHitRate(1000, 6000, 3000)).toBeCloseTo(0.6)
  })
  it('没有输入时返回 null，显示为横线', () => {
    expect(cacheHitRate(0, 0, 0)).toBeNull()
    expect(formatCacheHitRate(null)).toBe('—')
  })
  it('格式化成一位小数', () => {
    expect(formatCacheHitRate(0.8)).toBe('80.0%')
    expect(formatCacheHitRate(1)).toBe('100%')
  })
})
