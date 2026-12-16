/**
 * 豪API 二开：登录/注册页左侧大图标的“墨镜表情”。
 * 页面（如 LoginView）调用 provideHaoAuthStage() 拿到状态并修改，
 * 它包着的 AuthLayout 调用 useHaoAuthStage() 读取：
 *   - shy：正在输入密码，墨镜变暗（不偷看）
 *   - peek：点了显示密码，墨镜推上去
 *   - happy：成功了，闪一下
 * 页面没有提供时，AuthLayout 拿到的是普通状态，图标保持默认样子。
 */
import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'

export type HaoMood = '' | 'shy' | 'peek' | 'happy'

const KEY: InjectionKey<Ref<HaoMood>> = Symbol('hao-auth-mood')

export function provideHaoAuthStage(): Ref<HaoMood> {
  const mood = ref<HaoMood>('')
  provide(KEY, mood)
  return mood
}

export function useHaoAuthStage(): Ref<HaoMood> {
  return inject(KEY, () => ref<HaoMood>(''), true)
}
