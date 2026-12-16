<template>
  <!-- 豪API 二开：用户端页面大标题（顶栏标题会自动隐藏，避免重复） -->
  <header class="hao-ph" :class="{ flush }">
    <div class="hao-ph-text">
      <h1>{{ title }}</h1>
      <p v-if="sub">{{ sub }}</p>
    </div>
    <div v-if="$slots.default" class="hao-ph-acts">
      <slot />
    </div>
  </header>
</template>

<script setup lang="ts">
import { useHaoPageHeadFlag } from '@/composables/useHaoSkin'

defineProps<{
  title: string
  sub?: string
  /** 父容器已经有间距时去掉底部外边距 */
  flush?: boolean
}>()

useHaoPageHeadFlag()
</script>

<style scoped>
.hao-ph {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 24px;
  margin: 4px 0 24px;
  animation: hao-ph-rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.hao-ph.flush {
  margin-bottom: 0;
}
.hao-ph-text {
  min-width: 0;
}
.hao-ph h1 {
  margin: 0;
  font-size: 34px;
  line-height: 1.12;
  font-weight: 700;
  letter-spacing: -0.028em;
  color: var(--hao-ink, #1d1d1f);
}
.hao-ph p {
  margin: 8px 0 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--hao-mute, #6e6e73);
}
.hao-ph-acts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
@media (max-width: 640px) {
  .hao-ph {
    margin-bottom: 18px;
  }
  .hao-ph h1 {
    font-size: 28px;
  }
}
@keyframes hao-ph-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hao-ph {
    animation: none;
  }
}
</style>
