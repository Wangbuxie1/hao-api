// 豪API 二开：用户端统一外观开关。
// AppLayout 挂载时按路由给 <html> 加 hao-skin（非 /admin 页面），卸载时用计数器收回，
// 避免页面切换时先挂新页面、后卸旧页面把类名误删。
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

const counters: Record<string, number> = {}

function hold(className: string, on: () => boolean) {
  const el = () => (typeof document === 'undefined' ? null : document.documentElement)
  const apply = () => el()?.classList.toggle(className, on())
  onMounted(() => {
    counters[className] = (counters[className] ?? 0) + 1
    apply()
  })
  onBeforeUnmount(() => {
    counters[className] = Math.max(0, (counters[className] ?? 1) - 1)
    if (counters[className] === 0) el()?.classList.remove(className)
  })
  return apply
}

/** 在 AppLayout 里调用：用户端页面启用豪API外观，管理端保持原样。 */
export function useHaoSkin() {
  const route = useRoute()
  const isUserArea = () => !(route?.path ?? '').startsWith('/admin')
  const apply = hold('hao-skin', isUserArea)
  watch(() => route?.path, () => apply())
}

/** 在 HaoPageHead 里调用：页面有大标题时，顶栏不再重复显示标题。 */
export function useHaoPageHeadFlag() {
  hold('hao-has-head', () => true)
}
