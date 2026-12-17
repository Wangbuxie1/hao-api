<template>
  <!-- 豪API 二开：模型广场“按模型看”的一张卡片，点开看各分组价格 -->
  <article
    class="pmc"
    role="button"
    tabindex="0"
    data-test="plaza-model-card"
    @click="$emit('open')"
    @keydown.enter.prevent="$emit('open')"
    @keydown.space.prevent="$emit('open')"
  >
    <header class="pmc-top">
      <span class="pmc-pf">
        <PlatformIcon :platform="entry.platform as GroupPlatform" size="xs" />
        {{ platformLabel(entry.platform) }}
      </span>
      <span v-if="modeLabel" class="pmc-tag">{{ modeLabel }}</span>
      <span v-else-if="entry.best.tiered" class="pmc-tag">{{ t('hao.plaza.tiered') }}</span>
    </header>

    <div class="pmc-name">
      <code :title="entry.name">{{ entry.name }}</code>
      <button
        type="button"
        class="pmc-copy"
        :class="{ 'is-done': copied }"
        :title="t('hao.plaza.copy')"
        :aria-label="t('hao.plaza.copy')"
        @click.stop="copy"
      >
        <Icon :name="copied ? 'check' : 'copy'" size="xs" />
      </button>
    </div>

    <div v-if="entry.best.unit != null || isUnitMode" class="pmc-price is-unit">
      <b>{{ money(entry.best.unit, 1) }}</b>
      <span>{{ unitSuffix }}<template v-if="fromLabel"> {{ fromLabel }}</template></span>
    </div>
    <div v-else class="pmc-price">
      <div>
        <small>{{ t('hao.plaza.input') }}</small>
        <b>{{ money(entry.best.input) }}</b>
      </div>
      <div>
        <small>{{ t('hao.plaza.output') }}</small>
        <b>{{ money(entry.best.output) }}</b>
      </div>
      <span class="pmc-unit">{{ t('hao.plaza.perMillion') }}<template v-if="fromLabel"> · {{ fromLabel }}</template></span>
    </div>

    <div class="pmc-official">
      <template v-if="officialText">
        {{ t('hao.plaza.official') }} <s>{{ officialText }}</s>
      </template>
      <em v-if="entry.saving != null" class="pmc-save">{{ t('hao.plaza.saving', { n: savingPct }) }}</em>
    </div>

    <footer class="pmc-foot">
      <span>{{ t('hao.plaza.groupsAvailable', { n: entry.offers.length }) }}</span>
      <span class="pmc-best">
        {{ t('hao.plaza.cheapestIn', { group: entry.best.group.name }) }}
        <i>{{ formatRate(entry.best.rate) }}x</i>
      </span>
      <Icon name="chevronRight" size="xs" class="pmc-go" />
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { useClipboard } from '@/composables/useClipboard'
import { formatScaled } from '@/utils/pricing'
import { platformLabel } from '@/utils/platformColors'
import { BILLING_MODE_IMAGE, BILLING_MODE_TOKEN } from '@/constants/channel'
import type { PlazaCatalogEntry } from '@/utils/plazaCatalog'
import type { GroupPlatform } from '@/types'

const props = defineProps<{ entry: PlazaCatalogEntry }>()
defineEmits<{ open: [] }>()

const { t } = useI18n()
const { copyToClipboard } = useClipboard()

const isUnitMode = computed(() => props.entry.mode !== BILLING_MODE_TOKEN)
const modeLabel = computed(() => {
  if (!isUnitMode.value) return ''
  return props.entry.mode === BILLING_MODE_IMAGE ? t('hao.plaza.byImage') : t('hao.plaza.byRequest')
})
const unitSuffix = computed(() =>
  props.entry.mode === BILLING_MODE_IMAGE ? t('hao.plaza.perImage') : t('hao.plaza.perRequest')
)

/** 各分组价格不一样，或者有阶梯价，显示“起”。 */
const fromLabel = computed(() => {
  const costs = new Set(props.entry.offers.map((o) => `${o.input}|${o.output}|${o.unit}`))
  return costs.size > 1 || props.entry.best.tiered ? t('hao.plaza.from') : ''
})

function money(v: number | null | undefined, scale = 1_000_000): string {
  return v == null ? '—' : formatScaled(v, scale, 2)
}

const officialText = computed(() => {
  const o = props.entry.official
  if (!o || isUnitMode.value || o.input_price == null || o.output_price == null) return ''
  return `${money(o.input_price)} / ${money(o.output_price)}`
})

const savingPct = computed(() => Math.round((props.entry.saving ?? 0) * 100))

function formatRate(r: number): string {
  return String(Math.round(r * 1000) / 1000)
}

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  const ok = await copyToClipboard(props.entry.name)
  if (ok === false) return
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1500)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.pmc {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 14px;
  border-radius: 20px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  cursor: pointer;
  text-align: left;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease, border-color 0.2s ease;
  animation: pmc-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.pmc:hover {
  transform: translateY(-3px);
  border-color: rgba(0, 113, 227, 0.25);
  box-shadow: 0 14px 34px -14px rgba(0, 40, 100, 0.22);
}
.pmc:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.3);
}
@keyframes pmc-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}

.pmc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.pmc-pf {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #6e6e73;
}
.pmc-tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #6e6e73;
  background: #f2f2f4;
}

.pmc-name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.pmc-name code {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #1d1d1f;
}
.pmc-copy {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  color: #8e8e93;
  transition: all 0.2s ease;
}
.pmc-copy:hover {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.08);
}
.pmc-copy.is-done {
  color: #34c759;
}

.pmc-price {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 4px 22px;
}
.pmc-price small {
  display: block;
  font-size: 11px;
  color: #8e8e93;
}
.pmc-price b {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #1d1d1f;
  font-variant-numeric: tabular-nums;
}
.pmc-price.is-unit {
  align-items: baseline;
  gap: 6px;
}
.pmc-price.is-unit span,
.pmc-unit {
  font-size: 12px;
  color: #8e8e93;
}
.pmc-unit {
  flex-basis: 100%;
}

.pmc-official {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 22px;
  font-size: 12px;
  color: #8e8e93;
}
.pmc-official s {
  font-variant-numeric: tabular-nums;
}
.pmc-save {
  padding: 2px 8px;
  border-radius: 999px;
  font-style: normal;
  font-weight: 700;
  color: #1a8f3c;
  background: rgba(52, 199, 89, 0.12);
}

.pmc-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid #f0f0f2;
  font-size: 12px;
  color: #6e6e73;
}
.pmc-best {
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pmc-best i {
  margin-left: 4px;
  font-style: normal;
  font-weight: 700;
  color: #0071e3;
}
.pmc-go {
  flex-shrink: 0;
  color: #c7c7cc;
  transition: transform 0.25s ease, color 0.25s ease;
}
.pmc:hover .pmc-go {
  color: #0071e3;
  transform: translateX(2px);
}
</style>
