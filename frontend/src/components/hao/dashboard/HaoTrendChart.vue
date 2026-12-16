<template>
  <!-- 豪API 二开：用量趋势折线图（自己画 SVG，鼠标移上去看每个点） -->
  <div ref="wrap" class="hao-chart">
    <svg
      v-if="points.length"
      :viewBox="`0 0 ${width} ${HEIGHT}`"
      :class="{ hov: hoverIndex >= 0 }"
      role="img"
      :aria-label="label"
      @pointermove="onMove"
      @pointerleave="hoverIndex = -1"
    >
      <defs>
        <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0071e3" stop-opacity=".22" />
          <stop offset="1" stop-color="#0071e3" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g v-for="g in grid" :key="'g' + g.y">
        <line class="gl" :x1="PAD_L" :x2="width - PAD_R" :y1="g.y" :y2="g.y" />
        <text class="ax" :x="PAD_L - 8" :y="g.y + 4" text-anchor="end">{{ g.label }}</text>
      </g>
      <text
        v-for="l in xLabels"
        :key="'x' + l.i"
        class="ax"
        :x="l.x"
        :y="HEIGHT - 8"
        text-anchor="middle"
      >
        {{ l.label }}
      </text>
      <path class="ar" :d="areaPath" :fill="`url(#${gradId})`" />
      <path ref="lineEl" class="ln" :d="linePath" />
      <template v-if="hoverPoint">
        <line class="vl" :x1="hoverPoint.x" :x2="hoverPoint.x" :y1="PAD_T" :y2="HEIGHT - PAD_B" />
        <circle class="dot" :cx="hoverPoint.x" :cy="hoverPoint.y" r="5" />
      </template>
    </svg>
    <div
      v-if="hoverPoint"
      class="tip"
      :style="{ left: `${(hoverPoint.x / width) * 100}%`, top: `${(hoverPoint.y / HEIGHT) * 100}%` }"
    >
      {{ hoverPoint.label }}<br /><b>{{ format(hoverPoint.value) }}</b>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const props = defineProps<{
  points: { label: string; value: number }[]
  format: (value: number) => string
  axisFormat: (value: number) => string
  label: string
}>()

const HEIGHT = 250
const PAD_L = 48
const PAD_R = 10
const PAD_T = 12
const PAD_B = 28

const gradId = `hao-ga-${useId()}`
const wrap = ref<HTMLElement | null>(null)
const lineEl = ref<SVGPathElement | null>(null)
const width = ref(600)
const hoverIndex = ref(-1)
let observer: ResizeObserver | null = null

const maxValue = computed(() => {
  const max = Math.max(0, ...props.points.map((p) => p.value))
  return max > 0 ? max * 1.15 : 1
})

const coords = computed(() => {
  const n = props.points.length
  const inner = width.value - PAD_L - PAD_R
  return props.points.map((p, i) => ({
    ...p,
    x: PAD_L + inner * (n === 1 ? 0.5 : i / (n - 1)),
    y: PAD_T + (HEIGHT - PAD_T - PAD_B) * (1 - p.value / maxValue.value)
  }))
})

const linePath = computed(() => {
  const pts = coords.value
  if (!pts.length) return ''
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const cx = (a.x + b.x) / 2
    d += ` C${cx},${a.y} ${cx},${b.y} ${b.x},${b.y}`
  }
  return d
})

const areaPath = computed(() => {
  const pts = coords.value
  if (!pts.length) return ''
  const bottom = HEIGHT - PAD_B
  return `${linePath.value} L${pts[pts.length - 1].x},${bottom} L${pts[0].x},${bottom} Z`
})

const grid = computed(() =>
  [0, 1, 2, 3].map((k) => ({
    y: PAD_T + ((HEIGHT - PAD_T - PAD_B) * k) / 3,
    label: props.axisFormat(maxValue.value * (1 - k / 3))
  }))
)

const xLabels = computed(() => {
  const pts = coords.value
  const step = Math.max(1, Math.ceil(pts.length / 7))
  return pts
    .map((p, i) => ({ i, x: p.x, label: p.label }))
    .filter((p) => p.i % step === 0 || p.i === pts.length - 1)
})

const hoverPoint = computed(() => (hoverIndex.value >= 0 ? coords.value[hoverIndex.value] : null))

function onMove(event: PointerEvent): void {
  const svg = event.currentTarget as SVGSVGElement
  const rect = svg.getBoundingClientRect()
  if (!rect.width || !coords.value.length) return
  const x = ((event.clientX - rect.left) * width.value) / rect.width
  const n = coords.value.length
  const stepWidth = (width.value - PAD_L - PAD_R) / Math.max(1, n - 1)
  const i = Math.round((x - PAD_L) / stepWidth)
  hoverIndex.value = Math.max(0, Math.min(n - 1, i))
}

function drawIn(): void {
  const el = lineEl.value
  if (!el || typeof el.getTotalLength !== 'function') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const length = el.getTotalLength()
  el.style.transition = 'none'
  el.style.strokeDasharray = `${length}`
  el.style.strokeDashoffset = `${length}`
  el.getBoundingClientRect()
  el.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)'
  el.style.strokeDashoffset = '0'
}

function measure(): void {
  if (wrap.value?.clientWidth) width.value = wrap.value.clientWidth
}

watch(
  () => props.points,
  async () => {
    hoverIndex.value = -1
    await nextTick()
    drawIn()
  }
)

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && wrap.value) {
    observer = new ResizeObserver(measure)
    observer.observe(wrap.value)
  }
  nextTick(drawIn)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.hao-chart {
  position: relative;
  height: 250px;
}
.hao-chart svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.gl {
  stroke: var(--line, rgba(0, 0, 0, 0.07));
  stroke-width: 1;
}
.ax {
  font-size: 11px;
  fill: var(--mute2, #86868b);
}
.ln {
  fill: none;
  stroke: #0071e3;
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.dot {
  fill: var(--card, #fff);
  stroke: #0071e3;
  stroke-width: 2.5;
}
.vl {
  stroke: rgba(0, 113, 227, 0.3);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.tip {
  position: absolute;
  pointer-events: none;
  transform: translate(-50%, -115%);
  white-space: nowrap;
  border-radius: 10px;
  padding: 7px 11px;
  font-size: 12px;
  line-height: 1.4;
  color: #fff;
  background: rgba(29, 29, 31, 0.92);
}
.tip b {
  font-size: 14px;
}
</style>
