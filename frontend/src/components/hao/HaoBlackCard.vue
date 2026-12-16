<template>
  <!-- 豪API 二开：豪友黑卡（用户首页、充值、兑换、邀请返利共用） -->
  <div class="hbc" :class="{ wide }">
    <div class="hbc-top">
      <HaoMark class="hbc-mark" />
      <span>{{ brand || 'HAO API' }}</span>
      <em>{{ tag || 'BLACK' }}</em>
    </div>
    <div class="hbc-mid">
      <span class="hbc-cap">{{ caption }}</span>
      <b class="hbc-val"><slot name="value">{{ value }}</slot></b>
    </div>
    <div v-if="$slots.foot || foot || holder" class="hbc-bot">
      <div class="hbc-foot"><slot name="foot">{{ foot }}</slot></div>
      <span v-if="holder" class="hbc-holder">{{ holder }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import HaoMark from './HaoMark.vue'

defineProps<{
  caption?: string
  value?: string
  foot?: string
  holder?: string
  brand?: string
  tag?: string
  /** 横向矮卡（充值页等），默认是银行卡比例 */
  wide?: boolean
}>()
</script>

<style scoped>
.hbc {
  position: relative;
  aspect-ratio: 1.586;
  border-radius: 24px;
  padding: 24px 26px;
  color: #f5f5f7;
  background: radial-gradient(120% 90% at 0% 0%, #3a3a40, transparent 55%),
    linear-gradient(140deg, #202024, #0a0a0b 55%, #18181b);
  box-shadow: 0 40px 70px -40px rgba(0, 20, 60, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  isolation: isolate;
}
.hbc::before {
  content: '';
  position: absolute;
  inset: -40% -10% auto auto;
  width: 70%;
  height: 120%;
  background: linear-gradient(115deg, transparent 40%, rgba(255, 255, 255, 0.08) 50%, transparent 60%);
  transform: translateX(-120%);
  animation: hbc-shine 6s cubic-bezier(0.22, 1, 0.36, 1) 1s infinite;
  pointer-events: none;
  z-index: -1;
}
.hbc.wide {
  aspect-ratio: auto;
  min-height: 176px;
}
.hbc-top {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
}
.hbc-mark {
  width: 32px;
  height: 32px;
  flex: none;
}
.hbc-top em {
  margin-left: auto;
  font-style: normal;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.32em;
  color: #c9a96e;
}
.hbc-mid {
  margin-top: auto;
  padding-top: 18px;
}
.hbc-cap {
  display: block;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #a1a1a6;
}
.hbc-val {
  display: block;
  margin-top: 6px;
  font-size: clamp(30px, 3.4vw, 44px);
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #fff;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.hbc-bot {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-top: 14px;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: #a1a1a6;
}
.hbc-foot {
  min-width: 0;
}
.hbc-holder {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  letter-spacing: 0.12em;
  color: #d1d1d6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@keyframes hbc-shine {
  0%,
  60% {
    transform: translateX(-120%);
  }
  100% {
    transform: translateX(260%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hbc::before {
    animation: none;
  }
}
</style>
