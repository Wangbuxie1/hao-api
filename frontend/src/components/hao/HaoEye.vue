<template>
  <!-- 豪API 二开：密码框右侧的“墨镜”按钮，点一下墨镜推上去 = 显示密码 -->
  <button
    type="button"
    class="hao-eye"
    :class="{ on }"
    :aria-label="on ? t('hao.auth.hidePassword') : t('hao.auth.showPassword')"
    :aria-pressed="on"
    :disabled="disabled"
    @mousedown.prevent
    @click="emit('toggle')"
  >
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M7 21c2.4-3 5.4-4.5 9-4.5s6.6 1.5 9 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <circle cx="11" cy="22" r="1.8" fill="currentColor" />
      <circle cx="21" cy="22" r="1.8" fill="currentColor" />
      <g class="lens">
        <path d="M4 12h11v2.2c0 3-1.8 4-5.2 4S4 17.2 4 14.2Z M17 12h11v2.2c0 3-1.8 4-5.2 4S17 17.2 17 14.2Z" fill="currentColor" />
        <path d="M15 13h2" stroke="currentColor" stroke-width="2" />
      </g>
    </svg>
  </button>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ on: boolean; disabled?: boolean }>()
const emit = defineEmits<{ toggle: [] }>()
const { t } = useI18n()
</script>

<style scoped>
.hao-eye {
  position: absolute;
  right: 6px;
  top: 8px;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 12px;
  background: none;
  cursor: pointer;
  display: grid;
  place-items: center;
  color: #86868b;
  transition: background 0.2s, color 0.2s;
}
.hao-eye:hover {
  background: var(--bg2, #f5f5f7);
  color: var(--ink, #1d1d1f);
}
.hao-eye:disabled {
  cursor: default;
  opacity: 0.6;
}
.hao-eye svg {
  width: 26px;
  height: 26px;
}
.hao-eye .lens {
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.hao-eye.on .lens {
  transform: translateY(-5px) rotate(-6deg);
}
</style>
