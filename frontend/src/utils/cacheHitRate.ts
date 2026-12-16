// 豪API 二开：缓存命中率 = 缓存读取 / (普通输入 + 缓存读取 + 缓存写入)
// 计费里的 input_tokens 已经扣掉了缓存部分，所以三者相加才是完整的输入量
export function cacheHitRate(
  inputTokens: number | null | undefined,
  cacheReadTokens: number | null | undefined,
  cacheCreationTokens: number | null | undefined
): number | null {
  const read = Math.max(0, cacheReadTokens || 0)
  const total = Math.max(0, inputTokens || 0) + read + Math.max(0, cacheCreationTokens || 0)
  if (total <= 0) return null
  return read / total
}

export function formatCacheHitRate(rate: number | null): string {
  if (rate === null) return '—'
  const pct = rate * 100
  return `${pct >= 99.95 ? '100' : pct.toFixed(1)}%`
}
