<template>
  <!-- 豪API 二开：登录 / 注册 / 找回密码等页面共用的左右分栏布局（设计稿 hao/design/login.html） -->
  <main class="hao-auth">
    <!-- 左侧舞台：大图标、浮动的模型名、问候语和轮换的口号（窄屏隐藏） -->
    <section class="stage" :aria-label="siteName">
      <div class="halo" aria-hidden="true"></div>
      <router-link class="home" to="/" :title="t('hao.auth.backHome')">
        <img v-if="siteLogo" :src="siteLogo" alt="" />
        <HaoMark v-else />
        {{ siteName }}
      </router-link>
      <div class="iw">
        <HaoMark class="icon" :mood="mood" animated :label="t('hao.auth.iconLabel')" />
        <span v-for="name in tags" :key="name" class="tag">{{ name }}</span>
      </div>
      <h1 class="metal">
        {{ t(stageCopy.a) }}<br /><span class="blue">{{ t(stageCopy.hao) }}</span>{{ t(stageCopy.end) }}
      </h1>
      <div class="rot" aria-live="off">
        <span
          v-for="(s, i) in stageCopy.slogans"
          :key="s"
          :class="{ on: i === sloganIndex, out: i === sloganOut }"
        >{{ t(s) }}</span>
      </div>
      <div class="copy">&copy; {{ currentYear }} {{ siteName }}</div>
    </section>

    <!-- 右侧：表单区 -->
    <section class="side">
      <div class="panel">
        <router-link class="mini" to="/">
          <img v-if="siteLogo" :src="siteLogo" alt="" class="mini-logo" />
          <HaoMark v-else class="mini-logo" :mood="mood" />
          <b>{{ siteName }}</b>
        </router-link>

        <slot />

        <div class="foot">
          <slot name="footer" />
        </div>

        <div class="legal-copy">&copy; {{ currentYear }} {{ siteName }}. {{ t('hao.auth.rights') }}</div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores'
import { sanitizeUrl } from '@/utils/url'
import HaoMark from '@/components/hao/HaoMark.vue'
import { useHaoAuthStage } from '@/composables/useHaoAuthStage'

const props = withDefaults(
  defineProps<{
    /** 左侧问候语：login 欢迎回来、register 成为豪友、default 你好 */
    stage?: 'login' | 'register' | 'default'
  }>(),
  { stage: 'default' },
)

const { t } = useI18n()
const appStore = useAppStore()
const mood = useHaoAuthStage()

const siteName = computed(() => appStore.siteName || 'Sub2API')
const siteLogo = computed(() => sanitizeUrl(appStore.siteLogo || '', { allowRelative: true, allowDataUrl: true }))
const currentYear = computed(() => new Date().getFullYear())

const tags = ['Claude', 'GPT', 'Gemini', 'Grok']

const loginSlogans = [
  'hao.auth.stage.login1',
  'hao.auth.stage.login2',
  'hao.auth.stage.login3',
  'hao.auth.stage.login4',
]
const stageCopy = computed(() => {
  if (props.stage === 'login') {
    return { a: 'hao.auth.stage.loginA', hao: 'hao.auth.stage.loginHao', end: 'hao.auth.stage.loginEnd', slogans: loginSlogans }
  }
  if (props.stage === 'register') {
    return {
      a: 'hao.auth.stage.registerA',
      hao: 'hao.auth.stage.registerHao',
      end: 'hao.auth.stage.registerEnd',
      slogans: [
        'hao.auth.stage.register1',
        'hao.auth.stage.register2',
        'hao.auth.stage.register3',
        'hao.auth.stage.register4',
      ],
    }
  }
  return { a: 'hao.auth.stage.defaultA', hao: 'hao.auth.stage.defaultHao', end: 'hao.auth.stage.defaultEnd', slogans: loginSlogans }
})

// 口号每 3.2 秒换一句
const sloganIndex = ref(0)
const sloganOut = ref(-1)
let sloganTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  appStore.fetchPublicSettings()
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!reduce) {
    sloganTimer = setInterval(() => {
      sloganOut.value = sloganIndex.value
      sloganIndex.value = (sloganIndex.value + 1) % stageCopy.value.slogans.length
    }, 3200)
  }
})

onBeforeUnmount(() => {
  if (sloganTimer) clearInterval(sloganTimer)
})
</script>

<style scoped>
.hao-auth {
  --bg: #fff;
  --bg2: #f5f5f7;
  --ink: #1d1d1f;
  --mute: #6e6e73;
  --line: rgba(0, 0, 0, 0.08);
  --field: #d2d2d7;
  --blue: #0071e3;
  --red: #e30000;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  min-height: 100vh;
  min-height: 100svh;
  background: var(--bg);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
:global(html.dark) .hao-auth {
  --bg: #000;
  --bg2: #1c1c1e;
  --ink: #f5f5f7;
  --mute: #a1a1a6;
  --line: rgba(255, 255, 255, 0.12);
  --field: #424245;
  --blue: #2997ff;
}

/* ---------- 左侧舞台 ---------- */
.stage {
  position: relative;
  background: var(--bg2);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  text-align: center;
}
.halo {
  position: absolute;
  left: 50%;
  top: 44%;
  width: min(820px, 130%);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: radial-gradient(closest-side, rgba(0, 113, 227, 0.16), rgba(63, 184, 255, 0.06) 50%, transparent 72%);
  pointer-events: none;
}
.home {
  position: absolute;
  top: 22px;
  left: 26px;
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 700;
  font-size: 16px;
  color: var(--ink);
  transition: opacity 0.2s;
}
.home:hover {
  opacity: 0.75;
}
.home img,
.home svg {
  width: 28px;
  height: 28px;
  border-radius: 22.5%;
  object-fit: contain;
}
.iw {
  position: relative;
  width: clamp(150px, 17vw, 220px);
  aspect-ratio: 1;
  margin-bottom: 44px;
}
.icon {
  width: 100%;
  height: 100%;
  box-shadow: 0 46px 76px -32px rgba(0, 30, 80, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.04);
  animation: float 6s ease-in-out infinite;
}
.icon :deep(.shades) {
  animation: drop 1.3s cubic-bezier(0.3, 1.45, 0.5, 1) 0.4s backwards;
}
@keyframes float {
  50% {
    transform: translateY(-10px);
  }
}
@keyframes drop {
  0% {
    transform: translateY(-80px) rotate(-14deg);
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
.tag {
  position: absolute;
  padding: 8px 15px;
  border-radius: 980px;
  background: rgba(255, 255, 255, 0.88);
  color: #1d1d1f;
  border: 1px solid rgba(0, 0, 0, 0.08);
  box-shadow: 0 10px 26px -14px rgba(0, 30, 80, 0.35);
  font-weight: 600;
  font-size: 14px;
  white-space: nowrap;
  opacity: 0;
  animation: bob 5s ease-in-out infinite both;
}
.tag:nth-of-type(1) {
  left: -62%;
  top: 8%;
  animation-delay: 0.9s;
}
.tag:nth-of-type(2) {
  right: -58%;
  top: 0;
  animation-delay: 1.1s;
}
.tag:nth-of-type(3) {
  left: -50%;
  bottom: 4%;
  animation-delay: 1.3s;
}
.tag:nth-of-type(4) {
  right: -46%;
  bottom: 12%;
  animation-delay: 1.5s;
}
@keyframes bob {
  0% {
    opacity: 0;
    transform: translateY(16px);
  }
  12% {
    opacity: 1;
    transform: none;
  }
  50% {
    opacity: 1;
    transform: translateY(-8px);
  }
  100% {
    opacity: 1;
    transform: none;
  }
}
.stage h1 {
  position: relative;
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: clamp(40px, 4.6vw, 64px);
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.metal {
  background: linear-gradient(100deg, var(--ink) 0%, var(--ink) 38%, #7a7a80 46%, #fff 50%, #7a7a80 54%, var(--ink) 62%, var(--ink) 100%);
  background-size: 260% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: sheen 6s var(--ease) infinite;
}
.metal .blue {
  background: linear-gradient(100deg, #0071e3 0%, #0071e3 38%, #6fc3ff 46%, #e6f6ff 50%, #6fc3ff 54%, #0071e3 62%, #0071e3 100%);
  background-size: 260% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: inherit;
}
@keyframes sheen {
  0%,
  35% {
    background-position: 100% 0;
  }
  75%,
  100% {
    background-position: 0 0;
  }
}
.rot {
  position: relative;
  height: 1.5em;
  margin-top: 16px;
  font-size: clamp(17px, 1.6vw, 21px);
  color: var(--mute);
  font-weight: 500;
  width: 100%;
}
.rot span {
  position: absolute;
  inset: 0;
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 0.6s var(--ease), transform 0.8s var(--ease);
}
.rot span.on {
  opacity: 1;
  transform: none;
}
.rot span.out {
  opacity: 0;
  transform: translateY(-12px);
}
.stage .copy {
  position: absolute;
  bottom: 22px;
  font-size: 12px;
  color: #86868b;
}

/* ---------- 右侧表单区 ---------- */
.side {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 64px 28px;
}
.panel {
  width: min(400px, 100%);
}
.mini {
  display: none;
  align-items: center;
  gap: 12px;
  margin-bottom: 34px;
  color: var(--ink);
}
.mini-logo {
  width: 56px;
  height: 56px;
  border-radius: 22.5%;
  object-fit: contain;
  box-shadow: 0 14px 26px -12px rgba(0, 30, 80, 0.55);
}
.mini b {
  font-size: 20px;
}
.foot {
  margin-top: 30px;
  text-align: center;
  font-size: 15px;
  color: var(--mute);
}
.foot:empty {
  display: none;
}
.legal-copy {
  margin-top: 34px;
  text-align: center;
  font-size: 12px;
  color: #86868b;
}

/*
 * 统一表单控件的样子。
 * 找回密码、重置密码、第三方登录回调等页面没有逐个改，靠这里让它们和登录页风格一致。
 */
.panel :deep(h2) {
  color: var(--ink);
  letter-spacing: -0.03em;
}
.panel :deep(.input-label) {
  color: var(--mute);
  font-size: 14px;
  font-weight: 500;
}
.panel :deep(.input) {
  min-height: 52px;
  border-radius: 14px;
  border: 1px solid var(--field);
  background: var(--bg);
  color: var(--ink);
  font-size: 17px;
  box-shadow: none;
  transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
}
.panel :deep(.input:focus) {
  outline: none;
  border-color: var(--blue);
  box-shadow: 0 0 0 4px rgba(0, 113, 227, 0.14);
}
.panel :deep(.input.input-error) {
  border-color: var(--red);
  box-shadow: 0 0 0 4px rgba(227, 0, 0, 0.08);
}
.panel :deep(.btn) {
  border-radius: 14px;
  min-height: 50px;
  font-size: 16px;
  font-weight: 600;
  transition: transform 0.35s var(--ease), background 0.2s, box-shadow 0.3s, border-color 0.2s;
}
.panel :deep(.btn:active:not(:disabled)) {
  transform: scale(0.97);
}
.panel :deep(.btn-primary) {
  background: var(--blue);
  background-image: none;
  color: #fff;
  border: 0;
  box-shadow: none;
}
.panel :deep(.btn-primary:hover:not(:disabled)) {
  background: #0077ed;
  box-shadow: 0 14px 30px -14px rgba(0, 113, 227, 0.7);
}
.panel :deep(.btn-primary:disabled) {
  background: #7ab3ee;
  opacity: 1;
}
.panel :deep(.btn-secondary) {
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--field);
  box-shadow: none;
}
.panel :deep(.btn-secondary:hover:not(:disabled)) {
  background: var(--bg2);
}
.panel :deep(.text-primary-600),
.panel :deep(.text-primary-500) {
  color: var(--blue);
}

@media (max-width: 900px) {
  .hao-auth {
    grid-template-columns: minmax(0, 1fr);
  }
  .stage {
    display: none;
  }
  .mini {
    display: flex;
  }
  .side {
    padding: 40px 22px;
    align-items: flex-start;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hao-auth *,
  .hao-auth *::before,
  .hao-auth *::after {
    animation: none !important;
    transition: none !important;
  }
  .tag {
    opacity: 1;
  }
}
</style>
