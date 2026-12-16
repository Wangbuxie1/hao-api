<template>
  <div ref="rootEl" class="hao-landing">
    <svg class="defs" aria-hidden="true">
      <defs>
        <linearGradient id="hao-l-lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#3fb8ff" />
          <stop offset=".55" stop-color="#0071e3" />
          <stop offset="1" stop-color="#0047a8" />
        </linearGradient>
        <linearGradient id="hao-l-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2c2c30" />
          <stop offset="1" stop-color="#111113" />
        </linearGradient>
        <symbol id="hao-l-sym" viewBox="0 0 120 120">
          <rect width="120" height="120" rx="27" fill="url(#hao-l-bg)" />
          <g fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
            <path v-for="d in strokes" :key="d" :d="d" />
          </g>
          <g stroke="#fff" stroke-width="3.2" stroke-linejoin="round">
            <path :d="lensL" fill="url(#hao-l-lens)" />
            <path :d="lensR" fill="url(#hao-l-lens)" />
            <path d="M57 33 H63" fill="none" />
          </g>
          <path d="M37 34 L43 41 M69 34 L75 41" stroke="#bfe6ff" stroke-width="2" stroke-linecap="round" />
        </symbol>
      </defs>
    </svg>

    <!-- 顶部导航 -->
    <nav :aria-label="t('hao.landing.nav.mainNav')">
      <div class="wrap">
        <a class="brand" href="#top" @click.prevent="scrollToTop">
          <img v-if="siteLogo" :src="siteLogo" alt="" />
          <svg v-else aria-hidden="true"><use href="#hao-l-sym" /></svg>
          {{ siteName }}
        </a>
        <a class="nl hm" href="#features" @click.prevent="scrollToId('features')">{{ t('hao.landing.nav.features') }}</a>
        <a class="nl hm" href="#specs" @click.prevent="scrollToId('specs')">{{ t('hao.landing.nav.specs') }}</a>
        <a class="nl hm" href="#start" @click.prevent="scrollToId('start')">{{ t('hao.landing.nav.start') }}</a>
        <router-link v-if="showModelPlazaEntry" class="nl hm" to="/model-plaza">{{ t('nav.modelPlaza') }}</router-link>
        <a v-if="docUrl" class="nl" :href="docUrl" target="_blank" rel="noopener noreferrer">{{ t('hao.landing.nav.docs') }}</a>
        <div class="locale"><LocaleSwitcher /></div>
        <router-link class="pill" :to="isAuthenticated ? dashboardPath : '/login'">
          {{ isAuthenticated ? t('hao.landing.nav.console') : t('hao.landing.nav.login') }}
        </router-link>
      </div>
    </nav>

    <!-- 首屏：图标钉住，滚动时放大、模型名环绕、三句口号依次出现 -->
    <section id="top" ref="sceneEl" class="scene" :aria-label="t('hao.landing.hero.sectionLabel')">
      <div class="stick">
        <div ref="haloEl" class="halo" aria-hidden="true"></div>
        <div ref="heroTopEl" class="copy">
          <p class="kicker"><b>{{ siteName }}</b> · {{ t('hao.landing.hero.kickerTail') }}</p>
          <h1 class="hero-h metal">
            {{ t('hao.landing.hero.titleA') }}<br /><span class="blue">{{ t('hao.landing.hero.titleHao') }}</span>{{ t('hao.landing.hero.titleB') }}
          </h1>
          <p class="hero-s">{{ t('hao.landing.hero.sub') }}</p>
        </div>

        <div ref="iconWrapEl" class="iconwrap">
          <svg
            class="icon"
            :class="{ peek }"
            viewBox="0 0 120 120"
            role="img"
            :aria-label="t('hao.landing.hero.iconLabel')"
            @click="peek = !peek"
          >
            <defs>
              <clipPath id="hao-l-lensclip"><path :d="lensL" /><path :d="lensR" /></clipPath>
            </defs>
            <rect width="120" height="120" rx="27" fill="url(#hao-l-bg)" />
            <g fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
              <path v-for="d in strokes" :key="d" :d="d" />
            </g>
            <g class="shades">
              <g stroke="#fff" stroke-width="3.2" stroke-linejoin="round">
                <path :d="lensL" fill="url(#hao-l-lens)" />
                <path :d="lensR" fill="url(#hao-l-lens)" />
                <path d="M57 33 H63" fill="none" />
              </g>
              <g clip-path="url(#hao-l-lensclip)">
                <rect class="glint" x="0" y="20" width="12" height="40" fill="rgba(255,255,255,.55)" />
              </g>
              <path d="M37 34 L43 41 M69 34 L75 41" stroke="#bfe6ff" stroke-width="2" stroke-linecap="round" />
              <path
                class="spark"
                d="M82 26 L83.6 31.4 L89 33 L83.6 34.6 L82 40 L80.4 34.6 L75 33 L80.4 31.4 Z"
                fill="#fff"
              />
            </g>
          </svg>
          <div class="orbit" aria-hidden="true">
            <span v-for="(name, i) in orbitNames" :key="name" :ref="(el) => setOrbitRef(el, i)">{{ name }}</span>
          </div>
        </div>

        <div ref="heroBotEl" class="copy">
          <div class="cta">
            <router-link class="pill" :to="primaryTo">{{ primaryLabel }}</router-link>
            <a v-if="docUrl" class="pill ghost" :href="docUrl" target="_blank" rel="noopener noreferrer">{{ t('hao.landing.hero.docs') }}</a>
            <a v-else class="pill ghost" href="#features" @click.prevent="scrollToId('features')">{{ t('hao.landing.hero.more') }}</a>
          </div>
          <div class="hint" aria-hidden="true">{{ t('hao.landing.hero.scroll') }}<i></i></div>
        </div>

        <h2 v-for="(ph, i) in phrases" :key="i" :ref="(el) => setPhraseRef(el, i)" class="phrase">
          {{ t(ph.a) }}<br />{{ t(ph.b) }}<small>{{ t(ph.s) }}</small>
        </h2>
      </div>
    </section>

    <!-- 口号滚动条 -->
    <div class="marq" aria-hidden="true">
      <div>
        <span v-for="(m, i) in marqueeDouble" :key="i">{{ t(m) }}</span>
      </div>
    </div>

    <!-- 宣言：随滚动逐字点亮 -->
    <section class="mani" :aria-label="t('hao.landing.mani.label')">
      <div class="wrap">
        <p ref="maniEl">
          <span v-for="(g, i) in maniGlyphs" :key="i" :class="{ hl: g.hl, on: i < maniLit }">{{ g.c }}</span>
        </p>
      </div>
    </section>

    <!-- 黑卡 -->
    <section id="club" class="club">
      <div class="wrap">
        <h2 class="rv">
          {{ t('hao.landing.club.titleA') }}<br />{{ t('hao.landing.club.titleB') }}<span class="blue">{{ t('hao.landing.club.titleCard') }}</span>{{ t('hao.landing.club.titleEnd') }}
        </h2>
        <p class="lead rv" style="--d: 0.08s">{{ t('hao.landing.club.lead') }}</p>
        <div class="stage rv" style="--d: 0.12s">
          <div
            ref="cardEl"
            class="bcard"
            role="img"
            :aria-label="t('hao.landing.club.cardLabel')"
            @pointermove="onCardMove"
            @pointerleave="onCardLeave"
          >
            <div class="bc-top">
              <svg aria-hidden="true"><use href="#hao-l-sym" /></svg>{{ siteName }}<em>BLACK</em>
            </div>
            <div class="chipg" aria-hidden="true"></div>
            <div class="bc-num">sk-•••• •••• •••• 3f9a</div>
            <div class="bc-bot">
              <div>{{ t('hao.landing.club.holder') }}<b>{{ t('hao.landing.club.holderName') }}</b></div>
              <div style="text-align: right">{{ t('hao.landing.club.quota') }}<b>{{ t('hao.landing.club.quotaValue') }}</b></div>
            </div>
          </div>
        </div>
        <div class="perks rv" style="--d: 0.2s">
          <span>{{ t('hao.landing.club.perk1') }}</span>
          <span>{{ t('hao.landing.club.perk2') }}</span>
          <span>{{ t('hao.landing.club.perk3') }}</span>
          <span>{{ t('hao.landing.club.perk4') }}</span>
        </div>
      </div>
    </section>

    <!-- 六格功能 -->
    <section id="features" class="sec">
      <div class="wrap">
        <h2 class="rv">{{ t('hao.landing.features.titleA') }}<br />{{ t('hao.landing.features.titleB') }}</h2>
        <p class="lead rv" style="--d: 0.08s">{{ t('hao.landing.features.lead') }}</p>
        <div class="grid">
          <article class="tile rv">
            <div class="k">{{ t('hao.landing.features.f1k') }}</div>
            <h3>{{ t('hao.landing.features.f1h') }}</h3>
            <p>{{ t('hao.landing.features.f1p') }}</p>
            <div class="viz">
              <div class="chips"><span>/v1/messages</span><span>/v1/chat/completions</span><span>/v1/responses</span></div>
            </div>
          </article>
          <article class="tile rv" style="--d: 0.06s">
            <div class="k">{{ t('hao.landing.features.f2k') }}</div>
            <h3>{{ t('hao.landing.features.f2h') }}</h3>
            <p>{{ t('hao.landing.features.f2p') }}</p>
            <div class="viz">
              <div class="route" aria-hidden="true">
                <i v-for="n in 8" :key="n" :ref="(el) => setLaneRef(el, n - 1)"></i>
              </div>
              <div class="cap">{{ t('hao.landing.features.f2cap') }}</div>
            </div>
          </article>
          <article class="tile rv" style="--d: 0.12s">
            <div class="k">{{ t('hao.landing.features.f3k') }}</div>
            <h3>{{ t('hao.landing.features.f3h') }}</h3>
            <p>{{ t('hao.landing.features.f3p') }}</p>
            <div class="viz sess" aria-hidden="true">
              <div v-for="s in sessions" :key="s.n">
                {{ t('hao.landing.features.session') }} {{ s.n }}<em><b :style="{ '--w': s.w }"></b></em>
              </div>
            </div>
          </article>
          <article class="tile rv">
            <div class="k">{{ t('hao.landing.features.f4k') }}</div>
            <h3>{{ t('hao.landing.features.f4h') }}</h3>
            <p>{{ t('hao.landing.features.f4p') }}</p>
            <div class="viz line">
              <svg viewBox="0 0 300 84" preserveAspectRatio="none" aria-hidden="true">
                <path class="f" :d="linePath + ' L300 84 L0 84Z'" />
                <path class="p" :d="linePath" />
              </svg>
              <div class="cap">{{ t('hao.landing.features.sample') }}</div>
            </div>
          </article>
          <article class="tile rv" style="--d: 0.06s">
            <div class="k">{{ t('hao.landing.features.f5k') }}</div>
            <h3>{{ t('hao.landing.features.f5h') }}</h3>
            <div class="viz">
              <div class="ml"><span>{{ t('hao.landing.features.f5team') }}</span><span>72%</span></div>
              <div class="meter"><i style="--w: 72%"></i></div>
              <div class="ml"><span>{{ t('hao.landing.features.f5test') }}</span><span>35%</span></div>
              <div class="meter" style="margin-bottom: 0"><i style="--w: 35%"></i></div>
              <div class="cap">{{ t('hao.landing.features.sample') }}</div>
            </div>
          </article>
          <article class="tile rv" style="--d: 0.12s">
            <div class="k">{{ t('hao.landing.features.f6k') }}</div>
            <h3>{{ t('hao.landing.features.f6h') }}</h3>
            <p>{{ t('hao.landing.features.f6p') }}</p>
            <div class="viz">
              <div class="chips">
                <span>{{ t('hao.landing.features.payAlipay') }}</span>
                <span>{{ t('hao.landing.features.payWechat') }}</span>
                <span>{{ t('hao.landing.features.payStripe') }}</span>
                <span>{{ t('hao.landing.features.payCode') }}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- 规格 -->
    <section id="specs" class="specs" :aria-label="t('hao.landing.specs.label')">
      <div class="wrap s4">
        <div v-for="(s, i) in specs" :key="i" class="spec rv" :style="{ '--d': i * 0.06 + 's' }">
          <div class="v" :class="{ blue: s.blue }">{{ t(s.v) }}</div>
          <div class="l">{{ t(s.l) }}</div>
        </div>
      </div>
    </section>

    <!-- 三步接入 -->
    <section id="start" class="steps">
      <div class="wrap">
        <h2 class="rv">{{ t('hao.landing.steps.title') }}</h2>
        <p class="lead rv" style="--d: 0.08s">{{ t('hao.landing.steps.lead') }}</p>
        <div ref="stepsEl" class="sg">
          <div class="slist" role="tablist" :aria-label="t('hao.landing.steps.listLabel')">
            <button
              v-for="(st, i) in stepList"
              :key="i"
              class="st rv"
              :class="{ on: curStep === i }"
              role="tab"
              :aria-selected="curStep === i"
              :style="{ '--d': i * 0.06 + 's' }"
              @click="pickStep(i)"
            >
              <div class="n">{{ t(st.n) }}</div>
              <h3>{{ t(st.h) }}</h3>
              <p>{{ t(st.p) }}</p>
            </button>
          </div>
          <div class="term rv" style="--d: 0.1s" aria-live="polite">
            <div class="bar" aria-hidden="true"><i></i><i></i><i></i></div>
            <pre><template v-for="(tok, i) in visibleTokens" :key="i"><span v-if="tok.c" :class="tok.c">{{ tok.s }}</span><template v-else>{{ tok.s }}</template></template><span v-if="typing" class="caret"></span></pre>
          </div>
        </div>
      </div>
    </section>

    <!-- 收尾 -->
    <section class="final">
      <svg class="rv" aria-hidden="true"><use href="#hao-l-sym" /></svg>
      <h2 class="rv metal" style="--d: 0.06s">
        {{ t('hao.landing.final.titleA') }}<span class="blue">{{ t('hao.landing.final.titleHao') }}</span>{{ t('hao.landing.final.titleEnd') }}
      </h2>
      <p class="rv" style="--d: 0.12s">{{ t('hao.landing.final.sub') }}</p>
      <div class="cta rv" style="--d: 0.18s">
        <router-link class="pill" :to="primaryTo">{{ primaryLabel }}</router-link>
        <a v-if="docUrl" class="pill ghost" :href="docUrl" target="_blank" rel="noopener noreferrer">{{ t('hao.landing.hero.docs') }}</a>
      </div>
    </section>

    <footer>
      <div class="wrap">
        <span>&copy; {{ currentYear }} {{ siteName }}. {{ t('hao.landing.footer.rights') }}</span>
        <span>
          <a v-if="docUrl" :href="docUrl" target="_blank" rel="noopener noreferrer">{{ t('hao.landing.nav.docs') }}</a>
          <template v-if="docUrl"> · </template>
          <a href="#specs" @click.prevent="scrollToId('specs')">{{ t('hao.landing.nav.specs') }}</a>
        </span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
/**
 * 豪API 首页（二开）。
 * 对应设计稿 hao/design/home.html（v5），在 HomeView 的“默认首页”分支使用。
 * 后台设置了自定义首页内容或开启简洁首页时，仍走原来的逻辑，不会显示这里。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, type ComponentPublicInstance } from 'vue'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'

const props = defineProps<{
  siteName: string
  siteLogo: string
  docUrl: string
  isAuthenticated: boolean
  dashboardPath: string
  showModelPlazaEntry: boolean
  registrationEnabled: boolean
}>()

const i18n = useI18n()
const t = i18n.t
// 测试里会替换 useI18n，此时可能没有 locale，默认按中文处理
const localeCode = computed(() => String(i18n.locale?.value ?? 'zh'))

// ---- 标志的笔画（和 public/logo.svg 一致） ----
const strokes = [
  'M58 12 L61 19',
  'M27 25 H93',
  'M21 56 V49 H99 V56',
  'M36 63 H84',
  'M58 63 L40 75',
  'M53 71 C 67 76 67 96 60 107 L 53 102',
  'M59 83 L35 96',
  'M62 93 L40 108',
  'M64 80 L 91 101',
]
const lensL = 'M31 31 H57 V36 C57 43 53 45 45 45 C36 45 31 42 31 36 Z'
const lensR = 'M63 31 H89 V36 C89 42 84 45 75 45 C67 45 63 43 63 36 Z'
const linePath = 'M0 70 C30 66 50 50 80 54 S130 30 160 38 S210 16 240 22 S280 8 300 6'

const orbitNames = ['Claude', 'GPT', 'Gemini', 'Grok']
const phrases = [
  { a: 'hao.landing.phrases.p1a', b: 'hao.landing.phrases.p1b', s: 'hao.landing.phrases.p1s' },
  { a: 'hao.landing.phrases.p2a', b: 'hao.landing.phrases.p2b', s: 'hao.landing.phrases.p2s' },
  { a: 'hao.landing.phrases.p3a', b: 'hao.landing.phrases.p3b', s: 'hao.landing.phrases.p3s' },
]
const phraseRanges: Array<[number, number]> = [
  [0.24, 0.46],
  [0.48, 0.7],
  [0.72, 0.96],
]
const marquee = [
  'hao.landing.marquee.m1',
  'hao.landing.marquee.m2',
  'hao.landing.marquee.m3',
  'hao.landing.marquee.m4',
  'hao.landing.marquee.m5',
]
const marqueeDouble = [...marquee, ...marquee]
const sessions = [
  { n: 'A', w: '84%' },
  { n: 'B', w: '52%' },
  { n: 'C', w: '68%' },
]
const stepList = [
  { n: 'hao.landing.steps.n1', h: 'hao.landing.steps.h1', p: 'hao.landing.steps.p1' },
  { n: 'hao.landing.steps.n2', h: 'hao.landing.steps.h2', p: 'hao.landing.steps.p2' },
  { n: 'hao.landing.steps.n3', h: 'hao.landing.steps.h3', p: 'hao.landing.steps.p3' },
]
const specs = [
  { v: 'hao.landing.specs.s1v', l: 'hao.landing.specs.s1l', blue: true },
  { v: 'hao.landing.specs.s2v', l: 'hao.landing.specs.s2l', blue: false },
  { v: 'hao.landing.specs.s3v', l: 'hao.landing.specs.s3l', blue: false },
  { v: 'hao.landing.specs.s4v', l: 'hao.landing.specs.s4l', blue: true },
]

const currentYear = new Date().getFullYear()
const peek = ref(false)

// 主按钮：登录后进控制台；没登录时开放注册就去注册，否则去登录
const primaryTo = computed(() =>
  props.isAuthenticated ? props.dashboardPath : props.registrationEnabled ? '/register' : '/login',
)
const primaryLabel = computed(() =>
  props.isAuthenticated ? t('hao.landing.hero.ctaConsole') : t('hao.landing.hero.cta'),
)

// ---- 元素引用 ----
const rootEl = ref<HTMLElement | null>(null)
const sceneEl = ref<HTMLElement | null>(null)
const haloEl = ref<HTMLElement | null>(null)
const heroTopEl = ref<HTMLElement | null>(null)
const heroBotEl = ref<HTMLElement | null>(null)
const iconWrapEl = ref<HTMLElement | null>(null)
const maniEl = ref<HTMLElement | null>(null)
const cardEl = ref<HTMLElement | null>(null)
const stepsEl = ref<HTMLElement | null>(null)
const orbitEls: HTMLElement[] = []
const phraseEls: HTMLElement[] = []
const laneEls: HTMLElement[] = []
type RefEl = Element | ComponentPublicInstance | null
const asEl = (el: RefEl) => (el instanceof HTMLElement ? el : null)
function setOrbitRef(el: RefEl, i: number) {
  const e = asEl(el)
  if (e) orbitEls[i] = e
}
function setPhraseRef(el: RefEl, i: number) {
  const e = asEl(el)
  if (e) phraseEls[i] = e
}
function setLaneRef(el: RefEl, i: number) {
  const e = asEl(el)
  if (e) laneEls[i] = e
}

const reduceMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)

// ---- 页内跳转 ----
function scrollToId(id: string) {
  rootEl.value?.querySelector<HTMLElement>('#' + id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
}
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
}

// ---- 首屏滚动动画 ----
let sceneTick = false
function sceneFrame() {
  sceneTick = false
  const scene = sceneEl.value
  const top = heroTopEl.value
  const bot = heroBotEl.value
  const iw = iconWrapEl.value
  const halo = haloEl.value
  if (reduceMotion || !scene || !top || !bot || !iw || !halo) return
  const r = scene.getBoundingClientRect()
  const total = Math.max(1, scene.offsetHeight - window.innerHeight)
  const p = clamp(-r.top / total)
  const h = clamp(1 - p / 0.16)
  top.style.opacity = String(h)
  top.style.transform = `translateY(${-(1 - h) * 50}px)`
  bot.style.opacity = String(clamp(1 - p / 0.08))
  bot.style.pointerEvents = p > 0.08 ? 'none' : ''
  const g = easeOut(clamp((p - 0.04) / 0.28))
  const out = clamp((p - 0.92) / 0.08)
  iw.style.transform = `translateY(${-g * 3}vh) scale(${1 + g * 0.22 - out * 0.3})`
  iw.style.opacity = String(1 - out)
  halo.style.transform = `translate(-50%,-50%) scale(${0.9 + g * 0.4})`
  const ob = clamp((p - 0.2) / 0.1) * (1 - out)
  const R = iw.offsetWidth * 0.92
  const RX = Math.min(R * 1.55, window.innerWidth * 0.4)
  const rot = p * 300
  orbitEls.forEach((s, i) => {
    const a = ((rot + i * 90) * Math.PI) / 180
    const z = Math.sin(a)
    s.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * RX}px,${z * R * 0.5}px) scale(${0.85 + z * 0.15})`
    s.style.opacity = String(ob * (0.5 + (z + 1) * 0.25))
    s.style.zIndex = z > 0 ? '3' : '0'
  })
  phraseEls.forEach((e, i) => {
    const [a, b] = phraseRanges[i]
    const m = (a + b) / 2
    const d = Math.abs(p - m) / ((b - a) / 2)
    e.style.opacity = String(clamp((1 - d) * 2.4))
    e.style.transform = `translateY(${(p - m) * -120}px)`
  })
}

// ---- 宣言逐字点亮 ----
const maniGlyphs = computed(() => {
  // 中文按字点亮；英文等有空格的语言按词点亮
  const byWord = !localeCode.value.startsWith('zh')
  const parts: Array<[string, boolean]> = [
    [t('hao.landing.mani.a'), false],
    [t('hao.landing.mani.hl1'), true],
    [t('hao.landing.mani.b'), false],
    [t('hao.landing.mani.hl2'), true],
    [t('hao.landing.mani.c'), false],
  ]
  const out: Array<{ c: string; hl: boolean }> = []
  for (const [text, hl] of parts) {
    const pieces = byWord ? text.match(/\S+\s*|\s+/g) || [] : Array.from(text)
    for (const c of pieces) out.push({ c, hl })
  }
  return out
})
const maniLit = ref(reduceMotion ? Number.MAX_SAFE_INTEGER : 0)
let maniTick = false
function maniFrame() {
  maniTick = false
  const m = maniEl.value
  if (reduceMotion || !m) return
  const r = m.getBoundingClientRect()
  const vh = window.innerHeight
  const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35))
  maniLit.value = Math.round(p * maniGlyphs.value.length)
}

function onScroll() {
  if (!sceneTick) {
    sceneTick = true
    requestAnimationFrame(sceneFrame)
  }
  if (!maniTick) {
    maniTick = true
    requestAnimationFrame(maniFrame)
  }
}
function onResize() {
  sceneFrame()
  maniFrame()
}

// ---- 黑卡跟着鼠标转 ----
const canTilt =
  !reduceMotion && typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches
function onCardMove(e: PointerEvent) {
  const bc = cardEl.value
  if (!canTilt || !bc) return
  const r = bc.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width
  const y = (e.clientY - r.top) / r.height
  bc.style.transition = 'transform .15s ease-out'
  bc.style.setProperty('--ry', ((x - 0.5) * 22).toFixed(2) + 'deg')
  bc.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(2) + 'deg')
  bc.style.setProperty('--mx', (x * 100).toFixed(1) + '%')
  bc.style.setProperty('--my', (y * 100).toFixed(1) + '%')
}
function onCardLeave() {
  const bc = cardEl.value
  if (!canTilt || !bc) return
  bc.style.transition = ''
  bc.style.setProperty('--rx', '0deg')
  bc.style.setProperty('--ry', '0deg')
  bc.style.setProperty('--mx', '50%')
  bc.style.setProperty('--my', '30%')
}

// ---- 自动切换线路的小动画 ----
let laneTimer: ReturnType<typeof setInterval> | null = null
let laneK = 0
let laneBusy = 2
function laneStep() {
  if (!laneEls.length) return
  if (laneK % 8 === 0) laneBusy = Math.floor(Math.random() * 8)
  laneEls.forEach((e, i) => {
    e.classList.toggle('x', i === laneBusy)
    e.classList.remove('a')
  })
  let j = laneK % 8
  if (j === laneBusy) j = (j + 1) % 8
  void laneEls[j].offsetWidth
  laneEls[j].classList.add('a')
  laneK++
}

// ---- 三步接入 + 终端打字 ----
type Tok = { s: string; c?: string }
const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://example.com'
const stepTokens = computed<Tok[][]>(() => [
  [
    { s: t('hao.landing.steps.t1c'), c: 'c' },
    { s: '\n' },
    { s: '✓', c: 'g' },
    { s: ` ${t('hao.landing.steps.t1key')}  ` },
    { s: 'sk-••••••••3f9a', c: 'y' },
    { s: '\n' },
    { s: '✓', c: 'g' },
    { s: ` ${t('hao.landing.steps.t1quota')}    ${t('hao.landing.steps.t1quotaValue')}\n` },
    { s: '✓', c: 'g' },
    { s: ` ${t('hao.landing.steps.t1models')}    Claude · GPT · Gemini` },
  ],
  [
    { s: t('hao.landing.steps.t2c'), c: 'c' },
    { s: '\n' },
    { s: 'export', c: 'b' },
    { s: ' BASE_URL=' },
    { s: `"${baseUrl}"`, c: 'y' },
    { s: '\n' },
    { s: 'export', c: 'b' },
    { s: ' API_KEY=' },
    { s: '"sk-••••••••3f9a"', c: 'y' },
  ],
  [
    { s: 'curl', c: 'b' },
    { s: ' $BASE_URL/v1/messages \\\n  -H ' },
    { s: '"x-api-key: $API_KEY"', c: 'y' },
    { s: ' \\\n  -d ' },
    { s: '\'{"model":"claude-…","messages":[…]}\'', c: 'y' },
    { s: '\n\n' },
    { s: '200 OK', c: 'g' },
    { s: `  ${t('hao.landing.steps.t3res')}` },
  ],
])
const curStep = ref(0)
const typed = ref(Number.MAX_SAFE_INTEGER)
const stepLength = computed(() => stepTokens.value[curStep.value].reduce((n, tok) => n + tok.s.length, 0))
const typing = computed(() => typed.value < stepLength.value)
const visibleTokens = computed<Tok[]>(() => {
  let left = typed.value
  const out: Tok[] = []
  for (const tok of stepTokens.value[curStep.value]) {
    if (left <= 0) break
    const s = tok.s.slice(0, left)
    left -= s.length
    out.push({ s, c: tok.c })
  }
  return out
})
let typeTimer: ReturnType<typeof setTimeout> | null = null
let autoTimer: ReturnType<typeof setInterval> | null = null
function typeStep(i: number) {
  curStep.value = i
  if (typeTimer) clearTimeout(typeTimer)
  if (reduceMotion) {
    typed.value = Number.MAX_SAFE_INTEGER
    return
  }
  typed.value = 0
  const tick = () => {
    typed.value += 2
    if (typed.value < stepLength.value) typeTimer = setTimeout(tick, 16)
  }
  tick()
}
function pickStep(i: number) {
  if (autoTimer) {
    clearInterval(autoTimer)
    autoTimer = null
  }
  autoStopped = true
  typeStep(i)
}
let autoStopped = false

// ---- 进入视野时的淡入 ----
let revealObserver: IntersectionObserver | null = null
let stepsObserver: IntersectionObserver | null = null

onMounted(async () => {
  await nextTick()
  const root = rootEl.value
  if (!root) return
  if (typeof IntersectionObserver !== 'undefined') {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            revealObserver?.unobserve(e.target)
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' },
    )
    root.querySelectorAll('.rv').forEach((el) => revealObserver?.observe(el))
    if (stepsEl.value) {
      stepsObserver = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && !autoTimer && !autoStopped) {
            typeStep(0)
            if (!reduceMotion) autoTimer = setInterval(() => typeStep((curStep.value + 1) % 3), 5200)
          }
        },
        { threshold: 0.3 },
      )
      stepsObserver.observe(stepsEl.value)
    }
  } else {
    root.querySelectorAll('.rv').forEach((el) => el.classList.add('in'))
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  onResize()
  if (!reduceMotion) laneTimer = setInterval(laneStep, 450)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  revealObserver?.disconnect()
  stepsObserver?.disconnect()
  if (laneTimer) clearInterval(laneTimer)
  if (typeTimer) clearTimeout(typeTimer)
  if (autoTimer) clearInterval(autoTimer)
})
</script>

<style scoped>
/* 豪API 首页：浅色 Apple 风格。只作用在本组件内，不影响其它页面。 */
.hao-landing {
  --bg: #fff;
  --bg2: #f5f5f7;
  --ink: #1d1d1f;
  --mute: #6e6e73;
  --line: rgba(0, 0, 0, 0.08);
  --blue: #0071e3;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  color-scheme: light;
  background: var(--bg);
  color: var(--ink);
  font: 17px/1.55 -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif;
  overflow-x: clip;
  -webkit-font-smoothing: antialiased;
}
.hao-landing * {
  box-sizing: border-box;
  min-width: 0;
}
.hao-landing a {
  color: inherit;
  text-decoration: none;
}
.hao-landing h1,
.hao-landing h2,
.hao-landing h3 {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  letter-spacing: -0.03em;
  margin: 0;
  font-weight: 800;
}
.wrap {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 max(22px, env(safe-area-inset-left, 0px));
}
.hao-landing :focus-visible {
  outline: 2px solid var(--blue);
  outline-offset: 3px;
  border-radius: 8px;
}
.blue {
  color: var(--blue);
}
svg.defs {
  position: absolute;
  width: 0;
  height: 0;
}

/* nav */
nav {
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  height: 52px;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid var(--line);
}
nav .wrap {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 2px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 700;
  font-size: 16px;
  margin-right: auto;
  letter-spacing: -0.01em;
}
.brand svg,
.brand img {
  width: 28px;
  height: 28px;
  display: block;
  border-radius: 22.5%;
  object-fit: contain;
}
.nl {
  font-size: 13px;
  color: var(--mute);
  padding: 0 10px;
  height: 44px;
  display: flex;
  align-items: center;
  transition: color 0.2s;
}
.nl:hover {
  color: var(--ink);
}
.locale {
  margin: 0 6px;
  font-size: 13px;
}
.pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  padding: 0 28px;
  border-radius: 980px;
  background: var(--blue);
  color: #fff !important;
  font-size: 17px;
  font-weight: 500;
  transition: transform 0.4s var(--ease), background 0.2s, box-shadow 0.3s;
}
.pill:hover {
  background: #0077ed;
  box-shadow: 0 10px 28px -10px rgba(0, 113, 227, 0.6);
}
.pill:active {
  transform: scale(0.96);
}
nav .pill {
  height: 30px;
  padding: 0 15px;
  font-size: 12px;
}
.ghost {
  background: transparent;
  color: var(--blue) !important;
  padding: 0 14px;
}
.ghost:hover {
  background: transparent;
  box-shadow: none;
  text-decoration: underline;
}
.ghost::after {
  content: '';
  width: 7px;
  height: 7px;
  border: solid currentColor;
  border-width: 2px 2px 0 0;
  transform: rotate(45deg);
  margin-left: 8px;
}
@media (max-width: 700px) {
  .nl.hm {
    display: none;
  }
}

/* hero scene */
.scene {
  height: 330vh;
  position: relative;
}
.stick {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: max(80px, 10vh) 0 max(28px, 4vh);
}
.halo {
  position: absolute;
  left: 50%;
  top: 55%;
  width: min(900px, 150vw);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: radial-gradient(closest-side, rgba(0, 113, 227, 0.16), rgba(63, 184, 255, 0.06) 50%, transparent 72%);
  pointer-events: none;
}
.copy {
  position: relative;
  z-index: 2;
  width: 100%;
  text-align: center;
  padding: 0 22px;
}
.kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--mute);
  margin: 0 0 14px;
}
.kicker b {
  font-weight: 700;
  color: var(--ink);
}
.hero-h {
  font-size: clamp(40px, min(8.4vw, 10vh), 100px);
  line-height: 1.02;
}
.hero-s {
  font-size: clamp(17px, min(2vw, 2.6vh), 23px);
  color: var(--mute);
  margin: 16px auto 0;
  max-width: 28em;
  font-weight: 500;
  line-height: 1.45;
}
.cta {
  display: flex;
  gap: 8px;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
}
.hint {
  margin-top: 14px;
  font-size: 12px;
  color: #86868b;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.hint i {
  width: 1px;
  height: 30px;
  background: linear-gradient(#86868b, transparent);
  animation: drip 2.2s var(--ease) infinite;
  transform-origin: top;
}
@keyframes drip {
  0% {
    transform: scaleY(0);
  }
  60% {
    transform: scaleY(1);
  }
  100% {
    transform: scaleY(1);
    opacity: 0;
  }
}
.phrase {
  position: absolute;
  left: 0;
  right: 0;
  top: max(84px, 11vh);
  text-align: center;
  font-size: clamp(40px, 7vw, 92px);
  line-height: 1.04;
  opacity: 0;
  padding: 0 22px;
  pointer-events: none;
}
.phrase small {
  display: block;
  font-size: clamp(17px, 1.8vw, 22px);
  font-weight: 500;
  color: var(--mute);
  letter-spacing: 0;
  margin-top: 14px;
  line-height: 1.4;
}

/* the icon */
.iconwrap {
  position: relative;
  z-index: 1;
  flex: none;
  width: clamp(150px, min(26vw, 27vh), 270px);
  aspect-ratio: 1;
}
.icon {
  width: 100%;
  height: 100%;
  display: block;
  border-radius: 22.5%;
  box-shadow: 0 50px 80px -34px rgba(0, 30, 80, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.04);
  animation: float 6s ease-in-out infinite;
  cursor: pointer;
}
@keyframes float {
  50% {
    transform: translateY(-10px);
  }
}
.icon .shades {
  transition: transform 0.6s var(--ease);
  animation: drop 1.3s cubic-bezier(0.3, 1.45, 0.5, 1) 0.45s backwards;
}
.icon:hover .shades,
.icon.peek .shades {
  transform: translateY(-9px) rotate(-4deg);
}
@keyframes drop {
  0% {
    transform: translateY(-80px) rotate(-14deg);
    opacity: 0;
  }
  100% {
    transform: none;
    opacity: 1;
  }
}
.icon .glint {
  transform-box: view-box;
  transform: translateX(-60px);
  animation: glint 4.5s var(--ease) infinite;
}
@keyframes glint {
  0%,
  55% {
    transform: translateX(-60px);
  }
  85%,
  100% {
    transform: translateX(140px);
  }
}
.icon .spark {
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0);
  animation: spark 6s var(--ease) 1.6s infinite backwards;
}
@keyframes spark {
  0% {
    transform: scale(0) rotate(0);
  }
  6% {
    transform: scale(1.15) rotate(45deg);
  }
  14%,
  100% {
    transform: scale(0) rotate(90deg);
  }
}
.orbit {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}
.orbit span {
  position: absolute;
  white-space: nowrap;
  font-weight: 600;
  font-size: clamp(14px, 1.5vw, 18px);
  padding: 9px 16px;
  border-radius: 980px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid var(--line);
  box-shadow: 0 10px 26px -14px rgba(0, 30, 80, 0.35);
  opacity: 0;
}

/* swagger */
.metal {
  background: linear-gradient(100deg, #1d1d1f 0%, #1d1d1f 38%, #7a7a80 46%, #fff 50%, #7a7a80 54%, #1d1d1f 62%, #1d1d1f 100%);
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

/* marquee */
.marq {
  overflow: hidden;
  padding: 30px 0;
  border-block: 1px solid var(--line);
  background: var(--bg);
  -webkit-mask: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
  mask: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
}
.marq > div {
  display: flex;
  width: max-content;
  animation: mq 38s linear infinite;
}
.marq span {
  font-family: -apple-system, 'SF Pro Display', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: clamp(26px, 3.6vw, 44px);
  font-weight: 800;
  letter-spacing: -0.02em;
  white-space: nowrap;
  padding-right: 56px;
  display: flex;
  align-items: center;
  gap: 56px;
}
.marq span::after {
  content: '';
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--blue);
  flex: none;
}
.marq span:nth-child(even) {
  color: #c7c7cc;
}
.marq:hover > div {
  animation-play-state: paused;
}
@keyframes mq {
  to {
    transform: translateX(-50%);
  }
}

/* club / black card */
.club {
  padding: clamp(100px, 13vw, 170px) 0;
  background: var(--bg2);
  text-align: center;
  overflow: hidden;
}
.club h2 {
  font-size: clamp(38px, 5.6vw, 72px);
  line-height: 1.05;
}
.club .lead {
  margin-inline: auto;
}
.stage {
  perspective: 1200px;
  margin: 64px auto 0;
  width: min(540px, 88vw);
}
.bcard {
  --rx: 0deg;
  --ry: 0deg;
  --mx: 50%;
  --my: 30%;
  position: relative;
  aspect-ratio: 1.586;
  border-radius: 26px;
  padding: clamp(20px, 4.5vw, 32px);
  color: #f5f5f7;
  text-align: left;
  background: radial-gradient(120% 90% at 0% 0%, #3a3a40, transparent 55%), linear-gradient(140deg, #202024, #0a0a0b 55%, #18181b);
  box-shadow: 0 70px 110px -50px rgba(0, 20, 60, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.14), inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  transform: rotateX(var(--rx)) rotateY(var(--ry));
  transition: transform 0.5s var(--ease);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.bcard::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(circle at var(--mx) var(--my), rgba(255, 255, 255, 0.28), transparent 38%),
    linear-gradient(115deg, transparent 30%, rgba(120, 200, 255, 0.18) 42%, rgba(255, 170, 240, 0.14) 50%, rgba(255, 230, 140, 0.14) 58%, transparent 70%);
  background-size: 100% 100%, 250% 250%;
  background-position: 0 0, var(--mx) 50%;
  mix-blend-mode: screen;
  pointer-events: none;
}
.bcard::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.018) 0 1px, transparent 1px 3px);
  pointer-events: none;
}
.bc-top {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: clamp(15px, 2.4vw, 19px);
}
.bc-top svg {
  width: clamp(30px, 6vw, 40px);
  height: clamp(30px, 6vw, 40px);
  border-radius: 22.5%;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12);
}
.bc-top em {
  margin-left: auto;
  font-style: normal;
  font-size: clamp(11px, 1.8vw, 13px);
  letter-spacing: 0.32em;
  color: #c9a96e;
  font-weight: 600;
}
.chipg {
  width: clamp(42px, 8vw, 56px);
  aspect-ratio: 1.3;
  border-radius: 9px;
  margin-top: auto;
  background: linear-gradient(135deg, #f4dc9c, #b8954e 45%, #f1d48e 70%, #9c7a3a);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.25);
  position: relative;
}
.chipg::before {
  content: '';
  position: absolute;
  inset: 22% 0;
  border-block: 1px solid rgba(0, 0, 0, 0.3);
}
.chipg::after {
  content: '';
  position: absolute;
  inset: 0 38%;
  border-inline: 1px solid rgba(0, 0, 0, 0.3);
}
.bc-num {
  font: 500 clamp(15px, 3.1vw, 22px) ui-monospace, 'SF Mono', Menlo, monospace;
  letter-spacing: 0.14em;
  margin: clamp(10px, 2.4vw, 18px) 0 clamp(8px, 2vw, 14px);
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.6), 0 -1px 0 rgba(255, 255, 255, 0.12);
  white-space: nowrap;
}
.bc-bot {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  font-size: clamp(10px, 1.7vw, 12px);
  letter-spacing: 0.14em;
  color: #a1a1a6;
}
.bc-bot b {
  display: block;
  color: #f5f5f7;
  font-size: clamp(13px, 2.2vw, 16px);
  letter-spacing: 0.06em;
  font-weight: 600;
  margin-top: 4px;
}
.perks {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 44px;
}
.perks span {
  background: #fff;
  border-radius: 980px;
  padding: 10px 18px;
  font-size: 15px;
  font-weight: 500;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}
.stage.rv {
  opacity: 0;
  transform: translateY(60px) rotateX(38deg);
}
.stage.rv.in {
  opacity: 1;
  transform: none;
  transition: opacity 1.2s var(--ease), transform 1.6s var(--ease);
}
@media (hover: none) {
  .bcard {
    animation: idle 7s ease-in-out infinite;
  }
}
@keyframes idle {
  0%,
  100% {
    transform: rotateX(8deg) rotateY(-12deg);
  }
  50% {
    transform: rotateX(-4deg) rotateY(12deg);
  }
}

/* manifesto */
.mani {
  padding: clamp(110px, 15vw, 200px) 0;
}
.mani p {
  font-family: -apple-system, 'SF Pro Display', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: clamp(30px, 4.8vw, 56px);
  line-height: 1.18;
  font-weight: 800;
  letter-spacing: -0.025em;
  margin: 0;
  max-width: 16em;
}
.mani span {
  opacity: 0.13;
  transition: opacity 0.3s linear;
}
.mani span.on {
  opacity: 1;
}
.mani span.hl.on {
  color: var(--blue);
}

/* features */
.sec {
  padding: clamp(90px, 12vw, 150px) 0;
  background: var(--bg2);
}
.sec h2,
.steps h2 {
  font-size: clamp(38px, 5.6vw, 72px);
  line-height: 1.04;
}
.lead {
  font-size: clamp(19px, 2vw, 23px);
  color: var(--mute);
  margin: 16px 0 0;
  max-width: 30em;
  line-height: 1.45;
  font-weight: 500;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-top: 56px;
}
.tile {
  background: #fff;
  border-radius: 28px;
  padding: 32px 30px 30px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: transform 0.6s var(--ease), box-shadow 0.6s var(--ease);
}
.tile:hover {
  transform: translateY(-6px);
  box-shadow: 0 30px 60px -30px rgba(0, 30, 80, 0.25);
}
.tile .k {
  font-size: 14px;
  font-weight: 600;
  color: var(--blue);
  margin-bottom: 8px;
}
.tile h3 {
  font-size: clamp(23px, 2.2vw, 28px);
  line-height: 1.15;
}
.tile p {
  color: var(--mute);
  margin: 10px 0 0;
  font-size: 16px;
}
.viz {
  height: 118px;
  margin-top: auto;
  padding-top: 26px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
@media (max-width: 900px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.chips span {
  border: 1px solid var(--line);
  border-radius: 980px;
  padding: 7px 13px;
  font: 500 13px ui-monospace, 'SF Mono', Menlo, monospace;
  background: var(--bg2);
}
.route {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.route i {
  height: 34px;
  border-radius: 10px;
  background: var(--bg2);
  position: relative;
  overflow: hidden;
  transition: background 0.3s;
}
.route i::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(0, 113, 227, 0.55), transparent);
  transform: translateX(-100%);
}
.route i.a::after {
  animation: pass 1.1s var(--ease);
}
.route i.x {
  background: #ffe5e3;
}
@keyframes pass {
  to {
    transform: translateX(100%);
  }
}
.cap {
  font-size: 12px;
  color: #86868b;
  margin-top: 10px;
}
.sess {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.sess > div {
  display: grid;
  grid-template-columns: 72px 1fr;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--mute);
}
.sess em {
  height: 8px;
  border-radius: 8px;
  background: var(--bg2);
  overflow: hidden;
}
.sess em b {
  display: block;
  height: 100%;
  width: 0;
  border-radius: 8px;
  background: var(--blue);
  transition: width 1.4s var(--ease);
}
.in .sess em b {
  width: var(--w);
}
.ml {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--mute);
}
.meter {
  height: 8px;
  border-radius: 8px;
  background: var(--bg2);
  overflow: hidden;
  margin: 7px 0 14px;
}
.meter i {
  display: block;
  height: 100%;
  width: 0;
  border-radius: 8px;
  background: var(--blue);
  transition: width 1.6s var(--ease) 0.15s;
}
.in .meter i {
  width: var(--w);
}
.line svg {
  width: 100%;
  height: 84px;
  display: block;
}
.line .p {
  fill: none;
  stroke: var(--blue);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 700;
  stroke-dashoffset: 700;
  transition: stroke-dashoffset 2s var(--ease);
}
.line .f {
  fill: rgba(0, 113, 227, 0.08);
  opacity: 0;
  transition: opacity 1s 1s;
}
.in .line .p {
  stroke-dashoffset: 0;
}
.in .line .f {
  opacity: 1;
}

/* specs */
.specs {
  padding: clamp(70px, 9vw, 110px) 0;
}
.s4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px;
  text-align: center;
}
.spec .v {
  font-size: clamp(28px, 3.4vw, 46px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.05;
}
.spec .l {
  color: var(--mute);
  font-size: 15px;
  margin-top: 8px;
}
@media (max-width: 820px) {
  .s4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 40px;
  }
}

/* steps */
.steps {
  padding: clamp(90px, 12vw, 160px) 0;
  background: var(--bg2);
}
.steps h2,
.steps .lead {
  text-align: center;
  margin-inline: auto;
}
.sg {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
  gap: 48px;
  margin-top: 56px;
  align-items: start;
}
.slist {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.st {
  border: 0;
  background: none;
  text-align: left;
  font: inherit;
  color: inherit;
  padding: 22px 24px;
  border-radius: 22px;
  cursor: pointer;
  transition: background 0.5s var(--ease);
}
.st h3 {
  font-size: 24px;
  color: #86868b;
  transition: color 0.4s;
}
.st p {
  margin: 8px 0 0;
  color: var(--mute);
  font-size: 16px;
  max-height: 0;
  opacity: 0;
  overflow: hidden;
  transition: max-height 0.6s var(--ease), opacity 0.4s;
}
.st .n {
  font-size: 14px;
  font-weight: 600;
  color: #86868b;
  margin-bottom: 4px;
}
.st.on {
  background: #fff;
}
.st.on h3 {
  color: var(--ink);
}
.st.on p {
  max-height: 120px;
  opacity: 1;
}
.st.on .n {
  color: var(--blue);
}
.term {
  background: #1d1d1f;
  border-radius: 24px;
  padding: 20px 24px 28px;
  font: 14px/1.75 ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  min-height: 280px;
  position: sticky;
  top: 90px;
  box-shadow: 0 40px 80px -44px rgba(0, 30, 80, 0.6);
}
.term .bar {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.term .bar i {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #3a3a3c;
}
.term pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  color: #f5f5f7;
  font: inherit;
}
.c {
  color: #8e8e93;
}
.g {
  color: #30d158;
}
.b {
  color: #64d2ff;
}
.y {
  color: #ffd60a;
}
.caret {
  display: inline-block;
  width: 8px;
  height: 16px;
  background: #f5f5f7;
  vertical-align: -2px;
  animation: bl 1s steps(1) infinite;
}
@keyframes bl {
  50% {
    opacity: 0;
  }
}
@media (max-width: 860px) {
  .sg {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .term {
    position: static;
  }
}

/* final */
.final {
  text-align: center;
  padding: clamp(110px, 15vw, 200px) 0 clamp(90px, 12vw, 150px);
  position: relative;
  overflow: hidden;
}
.final::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 30%;
  width: min(900px, 150vw);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: radial-gradient(closest-side, rgba(0, 113, 227, 0.12), transparent 70%);
}
.final > * {
  position: relative;
}
.final > svg {
  width: 96px;
  height: 96px;
  border-radius: 22.5%;
  box-shadow: 0 30px 50px -24px rgba(0, 30, 80, 0.5);
  margin: 0 auto 34px;
  display: block;
}
.final h2 {
  font-size: clamp(48px, 8.4vw, 112px);
  line-height: 1;
}
.final > p {
  color: var(--mute);
  font-size: clamp(19px, 2vw, 23px);
  margin: 18px 0 30px;
  font-weight: 500;
}
footer {
  font-size: 12px;
  color: var(--mute);
  padding: 0 0 30px;
}
footer .wrap {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  border-top: 1px solid var(--line);
  padding-top: 18px;
}
footer a:hover {
  color: var(--ink);
}

/* reveal */
.rv {
  opacity: 0;
  transform: translateY(40px);
  transition: opacity 1s var(--ease), transform 1.2s var(--ease);
  transition-delay: var(--d, 0s);
}
.rv.in {
  opacity: 1;
  transform: none;
}
@media (prefers-reduced-motion: reduce) {
  .hao-landing *,
  .hao-landing *::before,
  .hao-landing *::after {
    animation: none !important;
    transition: none !important;
  }
  .rv {
    opacity: 1;
    transform: none;
  }
  .mani span {
    opacity: 1;
  }
  .scene {
    height: auto;
  }
  .stick {
    position: relative;
    height: auto;
    min-height: 100vh;
    gap: 40px;
  }
  .phrase {
    position: static;
    opacity: 1 !important;
  }
  .orbit {
    display: none;
  }
}
</style>
