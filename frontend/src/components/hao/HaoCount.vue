<template>
  <!-- 豪API 二开：数字从 0 滚到目标值（系统设置了减少动效时直接显示） -->
  <span class="num">{{ text }}</span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch, computed } from 'vue'

const props = withDefaults(
  defineProps<{ value: number; decimals?: number; prefix?: string; suffix?: string }>(),
  { decimals: 0, prefix: '', suffix: '' }
)

const shown = ref(0)
let frame = 0

function stop(): void {
  if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
  frame = 0
}

const formatter = computed(
  () =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: props.decimals,
      maximumFractionDigits: props.decimals
    })
)
const text = computed(() => props.prefix + formatter.value.format(shown.value) + props.suffix)

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

function run(to: number, from: number): void {
  stop()
  const target = Number.isFinite(to) ? to : 0
  if (reducedMotion() || typeof requestAnimationFrame === 'undefined') {
    shown.value = target
    return
  }
  const start = performance.now()
  const duration = 1100
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / duration)
    const eased = 1 - (1 - k) ** 3
    shown.value = from + (target - from) * eased
    if (k < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

watch(
  () => props.value,
  (to, from) => run(to, from ?? 0),
  { immediate: true }
)

onBeforeUnmount(stop)
</script>

<style scoped>
.num {
  font-variant-numeric: tabular-nums;
}
</style>
