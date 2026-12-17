import { describe, expect, it } from 'vitest'
import {
  CANVAS_HANDOFF_KEY,
  CANVAS_HANDOFF_MAX_AGE_MS,
  buildCanvasHandoff,
  clearStaleCanvasHandoff,
  normalizeCanvasBaseUrl,
  writeCanvasHandoff
} from '../canvasHandoff'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, String(v))
  }
}

describe('canvasHandoff', () => {
  it('normalizes the base url for the canvas', () => {
    expect(normalizeCanvasBaseUrl('https://api.hao.com/v1/', 'https://hao.com')).toBe('https://api.hao.com')
    expect(normalizeCanvasBaseUrl('https://api.hao.com/', 'https://hao.com')).toBe('https://api.hao.com')
    expect(normalizeCanvasBaseUrl('', 'https://hao.com/')).toBe('https://hao.com')
    expect(normalizeCanvasBaseUrl('api.hao.com', 'https://hao.com')).toBe('https://hao.com')
    expect(normalizeCanvasBaseUrl(null, 'https://hao.com')).toBe('https://hao.com')
  })

  it('builds and writes a handoff with a trimmed key name', () => {
    const storage = memoryStorage()
    const handoff = buildCanvasHandoff({ key: 'sk-abc', name: '  生图专用  ' }, 'https://hao.com', 1000)
    expect(handoff).toEqual({ baseUrl: 'https://hao.com', apiKey: 'sk-abc', keyName: '生图专用', ts: 1000 })
    writeCanvasHandoff(storage, handoff)
    expect(JSON.parse(storage.getItem(CANVAS_HANDOFF_KEY)!)).toEqual(handoff)
  })

  it('clears only stale or broken handoffs', () => {
    const storage = memoryStorage()
    writeCanvasHandoff(storage, buildCanvasHandoff({ key: 'k', name: 'n' }, 'https://hao.com', 10_000))
    clearStaleCanvasHandoff(storage, 10_000 + 1000)
    expect(storage.getItem(CANVAS_HANDOFF_KEY)).not.toBeNull()
    clearStaleCanvasHandoff(storage, 10_000 + CANVAS_HANDOFF_MAX_AGE_MS)
    expect(storage.getItem(CANVAS_HANDOFF_KEY)).toBeNull()

    storage.setItem(CANVAS_HANDOFF_KEY, '{not json')
    clearStaleCanvasHandoff(storage, 0)
    expect(storage.getItem(CANVAS_HANDOFF_KEY)).toBeNull()
  })
})
