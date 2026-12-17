<template>
  <AppLayout>
    <div class="hao-cv">
      <HaoPageHead :title="t('hao.canvas.title')" :sub="t('hao.canvas.sub')" flush />

      <!-- 介绍：左边文字，右边一张示意画布 -->
      <section class="cv-hero" data-test="canvas-hero">
        <div class="cv-hero-text">
          <h2>{{ t('hao.canvas.heroTitle') }}</h2>
          <p class="cv-hero-lead">{{ t('hao.canvas.heroText') }}</p>
          <ul class="cv-feats">
            <li>
              <span class="cv-feat-icon is-key"><Icon name="key" size="sm" :stroke-width="2" /></span>
              <div>
                <b>{{ t('hao.canvas.f1Title') }}</b>
                <span>{{ t('hao.canvas.f1Text') }}</span>
              </div>
            </li>
            <li>
              <span class="cv-feat-icon is-save"><Icon name="database" size="sm" :stroke-width="2" /></span>
              <div>
                <b>{{ t('hao.canvas.f2Title') }}</b>
                <span>{{ t('hao.canvas.f2Text') }}</span>
              </div>
            </li>
            <li>
              <span class="cv-feat-icon is-model"><Icon name="sparkles" size="sm" :stroke-width="2" /></span>
              <div>
                <b>{{ t('hao.canvas.f3Title') }}</b>
                <span>{{ t('hao.canvas.f3Text') }}</span>
              </div>
            </li>
          </ul>
        </div>

        <div class="cv-board" aria-hidden="true">
          <svg class="cv-wires" viewBox="0 0 360 260" preserveAspectRatio="none">
            <path d="M118 70 C 170 70, 170 128, 214 128" />
            <path d="M118 190 C 170 190, 170 140, 214 140" />
          </svg>
          <div class="cv-node cv-node-prompt">
            <i class="cv-dot" />
            <span class="cv-node-label">Prompt</span>
            <span class="cv-line w80" /><span class="cv-line w60" />
          </div>
          <div class="cv-node cv-node-ref">
            <i class="cv-dot is-orange" />
            <span class="cv-node-label">Image</span>
            <span class="cv-thumb is-ref" />
          </div>
          <div class="cv-node cv-node-out">
            <i class="cv-dot is-green" />
            <span class="cv-node-label">豪</span>
            <span class="cv-thumb is-out" />
          </div>
        </div>
      </section>

      <!-- 选密钥并进入 -->
      <section class="cv-panel" data-test="canvas-panel">
        <header class="cv-panel-head">
          <div>
            <h3>{{ t('hao.canvas.pickKey') }}</h3>
            <p>{{ t('hao.canvas.pickKeyHint') }}</p>
          </div>
        </header>

        <div v-if="loading" class="cv-empty"><LoadingSpinner /></div>
        <div v-else-if="loadError" class="cv-empty">
          <p>{{ t('hao.canvas.loadFailed') }}</p>
          <button type="button" class="cv-btn-ghost" @click="loadKeys">{{ t('common.refresh') }}</button>
        </div>
        <div v-else-if="!keys.length" class="cv-empty" data-test="canvas-no-keys">
          <p>{{ t('hao.canvas.noKeys') }}</p>
          <router-link to="/keys" class="cv-btn-ghost">{{ t('hao.canvas.createKey') }}</router-link>
        </div>
        <ul v-else class="cv-keys" role="radiogroup" data-test="canvas-keys">
          <li v-for="k in keys" :key="k.id">
            <label class="cv-key" :class="{ 'is-on': selectedId === k.id, 'is-off': !isUsable(k) }">
              <input
                v-model="selectedId"
                type="radio"
                name="canvas-key"
                :value="k.id"
                :disabled="!isUsable(k)"
              />
              <span class="cv-radio" />
              <span class="cv-key-main">
                <b>{{ k.name }}</b>
                <code>{{ maskKey(k.key) }}</code>
              </span>
              <span class="cv-key-group">
                <template v-if="k.group">
                  <PlatformIcon :platform="k.group.platform" size="xs" />
                  {{ k.group.name }}
                </template>
                <template v-else>{{ t('hao.canvas.keyNoGroup') }}</template>
              </span>
              <span v-if="!isUsable(k)" class="cv-key-off">{{ t('hao.canvas.keyInactive') }}</span>
            </label>
          </li>
        </ul>

        <footer class="cv-actions">
          <div class="cv-actions-main">
            <button
              type="button"
              class="cv-btn"
              :disabled="!selectedKey"
              data-test="canvas-enter"
              @click="enterWithKey"
            >
              {{ t('hao.canvas.enter') }}
              <Icon name="arrowRight" size="sm" :stroke-width="2" />
            </button>
            <span class="cv-hint">{{ t('hao.canvas.enterHint') }}</span>
          </div>
          <button type="button" class="cv-link" data-test="canvas-enter-direct" @click="enterDirect">
            {{ t('hao.canvas.enterDirect') }}
          </button>
        </footer>
      </section>

      <p class="cv-credit">
        {{ t('hao.canvas.credit') }}
        <a href="https://github.com/basketikun/infinite-canvas" target="_blank" rel="noopener noreferrer">
          {{ t('hao.canvas.openSource') }}
        </a>
      </p>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppLayout from '@/components/layout/AppLayout.vue'
import HaoPageHead from '@/components/hao/HaoPageHead.vue'
import Icon from '@/components/icons/Icon.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { keysAPI } from '@/api/keys'
import { useAppStore } from '@/stores/app'
import type { ApiKey } from '@/types'
import {
  CANVAS_PATH,
  buildCanvasHandoff,
  clearCanvasHandoff,
  clearStaleCanvasHandoff,
  normalizeCanvasBaseUrl,
  writeCanvasHandoff
} from '@/utils/canvasHandoff'

const { t } = useI18n()
const appStore = useAppStore()

const keys = ref<ApiKey[]>([])
const loading = ref(true)
const loadError = ref(false)
const selectedId = ref<number | null>(null)

const selectedKey = computed(() => keys.value.find((k) => k.id === selectedId.value && isUsable(k)) || null)

function isUsable(k: ApiKey): boolean {
  return k.status === 'active'
}

function maskKey(value: string): string {
  if (!value) return ''
  return value.length <= 12 ? value : `${value.slice(0, 6)}…${value.slice(-4)}`
}

async function loadKeys() {
  loading.value = true
  loadError.value = false
  try {
    const res = await keysAPI.list(1, 100)
    const items = res.items || []
    // 能用的排前面，其余保持原顺序
    keys.value = [...items].sort((a, b) => Number(isUsable(b)) - Number(isUsable(a)))
    if (!selectedKey.value) selectedId.value = keys.value.find(isUsable)?.id ?? null
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function openCanvas(): boolean {
  const win = window.open(CANVAS_PATH, '_blank')
  if (!win) return false
  try {
    win.opener = null
  } catch {
    // 某些浏览器不允许改，忽略
  }
  return true
}

async function enterWithKey() {
  const key = selectedKey.value
  if (!key) return
  const settings = await appStore.fetchPublicSettings().catch(() => null)
  const baseUrl = normalizeCanvasBaseUrl(settings?.api_base_url, window.location.origin)
  try {
    writeCanvasHandoff(window.localStorage, buildCanvasHandoff(key, baseUrl))
  } catch {
    // 本地存储不可用时直接进入，画布里可以手动填写
  }
  if (!openCanvas()) {
    clearCanvasHandoff(window.localStorage)
    appStore.showWarning(t('hao.canvas.popupBlocked'))
  }
}

function enterDirect() {
  if (!openCanvas()) appStore.showWarning(t('hao.canvas.popupBlocked'))
}

onMounted(() => {
  clearStaleCanvasHandoff(window.localStorage)
  void loadKeys()
})
</script>

<style scoped>
.hao-cv {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* 介绍 */
.cv-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 28px;
  align-items: center;
  padding: 28px;
  border-radius: 24px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
@media (max-width: 900px) {
  .cv-hero {
    grid-template-columns: 1fr;
  }
}
.cv-hero-text h2 {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #1d1d1f;
}
.cv-hero-lead {
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.6;
  color: #6e6e73;
}
.cv-feats {
  margin: 22px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.cv-feats li {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.cv-feats li div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.cv-feats b {
  font-size: 14px;
  font-weight: 600;
  color: #1d1d1f;
}
.cv-feats li div span {
  font-size: 13px;
  line-height: 1.55;
  color: #6e6e73;
}
.cv-feat-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
}
.cv-feat-icon.is-key { background: rgba(255, 149, 0, 0.12); color: #c96a00; }
.cv-feat-icon.is-save { background: rgba(0, 122, 255, 0.1); color: #0066d6; }
.cv-feat-icon.is-model { background: rgba(175, 82, 222, 0.12); color: #8e3fbd; }

/* 示意画布 */
.cv-board {
  position: relative;
  height: 260px;
  border-radius: 20px;
  overflow: hidden;
  background-color: #f5f5f7;
  background-image: radial-gradient(rgba(0, 0, 0, 0.12) 1px, transparent 1px);
  background-size: 16px 16px;
}
.cv-wires {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.cv-wires path {
  fill: none;
  stroke: #c7c7cc;
  stroke-width: 2;
  stroke-dasharray: 5 5;
  animation: cv-flow 1.6s linear infinite;
}
@keyframes cv-flow {
  to { stroke-dashoffset: -20; }
}
.cv-node {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  animation: cv-float 6s ease-in-out infinite;
}
.cv-node-prompt { left: 6%; top: 12%; width: 32%; }
.cv-node-ref { left: 6%; top: 56%; width: 32%; animation-delay: -2s; }
.cv-node-out { right: 6%; top: 22%; width: 38%; animation-delay: -4s; }
@keyframes cv-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}
@media (prefers-reduced-motion: reduce) {
  .cv-node, .cv-wires path { animation: none; }
}
.cv-dot {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #0a84ff;
}
.cv-dot.is-orange { background: #ff9f0a; }
.cv-dot.is-green { background: #34c759; }
.cv-node-label {
  font-size: 11px;
  font-weight: 600;
  color: #86868b;
}
.cv-line {
  height: 6px;
  border-radius: 3px;
  background: #e8e8ed;
}
.cv-line.w80 { width: 80%; }
.cv-line.w60 { width: 60%; }
.cv-thumb {
  display: block;
  border-radius: 10px;
}
.cv-thumb.is-ref {
  height: 42px;
  background: linear-gradient(135deg, #ffd8a8, #ffb3c7);
}
.cv-thumb.is-out {
  height: 110px;
  background:
    radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.55), transparent 40%),
    linear-gradient(135deg, #ff9f0a 0%, #ff375f 55%, #bf5af2 100%);
}

/* 选密钥 */
.cv-panel {
  padding: 22px 24px;
  border-radius: 24px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
.cv-panel-head h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 650;
  color: #1d1d1f;
}
.cv-panel-head p {
  margin: 4px 0 0;
  font-size: 13px;
  color: #86868b;
}
.cv-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 28px 0 12px;
  font-size: 14px;
  color: #6e6e73;
}
.cv-keys {
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 10px;
}
.cv-key {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}
.cv-key:hover { background: #fafafa; }
.cv-key.is-on {
  border-color: #1d1d1f;
  box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.06);
}
.cv-key.is-off {
  cursor: not-allowed;
  opacity: 0.55;
}
.cv-key input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.cv-radio {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.5px solid #c7c7cc;
  transition: border 0.15s ease;
}
.cv-key.is-on .cv-radio {
  border: 5px solid #1d1d1f;
}
.cv-key input:focus-visible + .cv-radio {
  outline: 2px solid #0a84ff;
  outline-offset: 2px;
}
.cv-key-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.cv-key-main b {
  font-size: 14px;
  font-weight: 600;
  color: #1d1d1f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cv-key-main code {
  font-size: 12px;
  color: #86868b;
}
.cv-key-group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 140px;
  font-size: 12px;
  color: #6e6e73;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cv-key-off {
  position: absolute;
  top: 8px;
  right: 10px;
  font-size: 11px;
  color: #ff3b30;
}
.cv-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}
.cv-actions-main {
  display: flex;
  align-items: center;
  gap: 12px;
}
.cv-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 22px;
  border-radius: 999px;
  background: #1d1d1f;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  transition: transform 0.15s ease, opacity 0.15s ease;
}
.cv-btn:hover:not(:disabled) { transform: translateY(-1px); }
.cv-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.cv-hint {
  font-size: 12px;
  color: #86868b;
}
.cv-link {
  font-size: 13px;
  color: #0066cc;
}
.cv-link:hover { text-decoration: underline; }
.cv-btn-ghost {
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  font-size: 13px;
  color: #1d1d1f;
}
.cv-credit {
  margin: 0;
  font-size: 12px;
  color: #86868b;
  text-align: center;
}
.cv-credit a {
  color: #0066cc;
}
</style>
