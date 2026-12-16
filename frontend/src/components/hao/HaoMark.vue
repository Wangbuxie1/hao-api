<template>
  <!-- 豪API 墨镜标志。mood 控制墨镜：shy 变暗、peek 推上去偷看、happy 闪一下 -->
  <svg class="hao-mark" :class="mood" viewBox="0 0 120 120" :role="label ? 'img' : undefined" :aria-label="label || undefined" :aria-hidden="label ? undefined : 'true'">
    <defs>
      <linearGradient :id="lensId" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#3fb8ff" />
        <stop offset=".55" stop-color="#0071e3" />
        <stop offset="1" stop-color="#0047a8" />
      </linearGradient>
      <linearGradient :id="bgId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2c2c30" />
        <stop offset="1" stop-color="#111113" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="27" :fill="`url(#${bgId})`" />
    <g fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
      <path v-for="d in strokes" :key="d" :d="d" />
    </g>
    <g class="shades">
      <g stroke="#fff" stroke-width="3.2" stroke-linejoin="round">
        <path d="M31 31 H57 V36 C57 43 53 45 45 45 C36 45 31 42 31 36 Z" :fill="`url(#${lensId})`" />
        <path d="M63 31 H89 V36 C89 42 84 45 75 45 C67 45 63 43 63 36 Z" :fill="`url(#${lensId})`" />
        <path d="M57 33 H63" fill="none" />
      </g>
      <path d="M37 34 L43 41 M69 34 L75 41" stroke="#bfe6ff" stroke-width="2" stroke-linecap="round" />
      <path
        v-if="animated"
        class="spark"
        d="M82 26 L83.6 31.4 L89 33 L83.6 34.6 L82 40 L80.4 34.6 L75 33 L80.4 31.4 Z"
        fill="#fff"
      />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue'

withDefaults(
  defineProps<{
    mood?: '' | 'shy' | 'peek' | 'happy'
    animated?: boolean
    label?: string
  }>(),
  { mood: '', animated: false, label: '' },
)

// 每个实例用自己的渐变 id，页面上放几个都不会互相串色
const uid = useId()
const lensId = `hao-lens-${uid}`
const bgId = `hao-bg-${uid}`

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
</script>

<style scoped>
.hao-mark {
  display: block;
  border-radius: 22.5%;
}
.shades {
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), filter 0.5s;
}
.hao-mark.shy .shades {
  filter: brightness(0.45) saturate(0.7);
  transform: translateY(2px);
}
.hao-mark.peek .shades {
  transform: translateY(-10px) rotate(-5deg);
}
.hao-mark.happy .shades {
  transform: translateY(-3px) rotate(3deg);
}
.spark {
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0);
  animation: spark 6s cubic-bezier(0.22, 1, 0.36, 1) 1.6s infinite backwards;
}
.hao-mark.happy .spark {
  animation: spark 1.2s cubic-bezier(0.22, 1, 0.36, 1) 2;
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
@media (prefers-reduced-motion: reduce) {
  .shades,
  .spark {
    transition: none !important;
    animation: none !important;
  }
}
</style>
