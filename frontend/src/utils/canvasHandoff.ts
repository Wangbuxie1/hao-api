// 豪API 二开：把用户选的密钥交给内置无限画布（/studio/）。
// 画布和豪API 在同一个域名下，所以用本地存储交接，密钥不经过网址；
// 画布读到后立刻删掉，两分钟内没读就作废（canvas 侧的 importChannelFromHao 也按这个时限判断）。

export const CANVAS_PATH = '/studio/'
export const CANVAS_HANDOFF_KEY = 'hao-canvas:handoff'
export const CANVAS_HANDOFF_MAX_AGE_MS = 2 * 60 * 1000

export interface CanvasHandoff {
  baseUrl: string
  apiKey: string
  keyName: string
  ts: number
}

/** 画布要的是站点根地址，它自己会补 /v1。去掉末尾的斜杠和 /v1。 */
export function normalizeCanvasBaseUrl(raw: string | null | undefined, fallbackOrigin: string): string {
  const value = (raw || '').trim().replace(/\/+$/, '').replace(/\/v1$/i, '')
  return /^https?:\/\//i.test(value) ? value : fallbackOrigin.replace(/\/+$/, '')
}

export function buildCanvasHandoff(
  key: { key: string; name: string },
  baseUrl: string,
  now: number = Date.now()
): CanvasHandoff {
  return { baseUrl, apiKey: key.key, keyName: (key.name || '').trim().slice(0, 40), ts: now }
}

export function writeCanvasHandoff(storage: Storage, handoff: CanvasHandoff): void {
  storage.setItem(CANVAS_HANDOFF_KEY, JSON.stringify(handoff))
}

export function clearCanvasHandoff(storage: Storage): void {
  try {
    storage.removeItem(CANVAS_HANDOFF_KEY)
  } catch {
    // 浏览器不让写本地存储时什么也不做
  }
}

/** 页面打开时清掉过期的交接，免得密钥一直留在本地存储里。 */
export function clearStaleCanvasHandoff(storage: Storage, now: number = Date.now()): void {
  try {
    const raw = storage.getItem(CANVAS_HANDOFF_KEY)
    if (raw === null) return
    const ts = (JSON.parse(raw) as Partial<CanvasHandoff>).ts
    if (typeof ts !== 'number' || now - ts >= CANVAS_HANDOFF_MAX_AGE_MS || now < ts) {
      storage.removeItem(CANVAS_HANDOFF_KEY)
    }
  } catch {
    clearCanvasHandoff(storage)
  }
}
