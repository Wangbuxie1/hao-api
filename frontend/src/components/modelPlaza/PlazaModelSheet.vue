<template>
  <!-- 豪API 二开：点开模型卡片后，列出这个模型在每个分组的实付价 -->
  <BaseDialog :show="!!entry" :title="entry?.name ?? ''" width="wide" close-on-click-outside @close="$emit('close')">
    <div v-if="entry" class="pms" data-test="plaza-model-sheet">
      <div class="pms-head">
        <span class="pms-pf">
          <PlatformIcon :platform="entry.platform as GroupPlatform" size="sm" />
          {{ platformLabel(entry.platform) }}
        </span>
        <span v-if="officialText" class="pms-official">
          {{ t('hao.plaza.official') }} {{ officialText }}
          <small>{{ t('hao.plaza.perMillion') }}</small>
        </span>
        <button type="button" class="pms-copy" @click="copy">
          <Icon :name="copied ? 'check' : 'copy'" size="xs" />
          {{ copied ? t('hao.plaza.copied') : t('hao.plaza.copy') }}
        </button>
      </div>

      <div class="pms-table-wrap">
        <table class="pms-table">
          <thead>
            <tr>
              <th>{{ t('hao.plaza.detailGroup') }}</th>
              <th class="num">{{ t('hao.plaza.detailRate') }}</th>
              <template v-if="isToken">
                <th class="num">{{ t('hao.plaza.input') }}</th>
                <th class="num">{{ t('hao.plaza.output') }}</th>
                <th class="num">{{ t('hao.plaza.cacheRead') }}</th>
                <th class="num">{{ t('hao.plaza.cacheWrite') }}</th>
              </template>
              <th v-else class="num">{{ t('hao.plaza.unitPrice') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(o, i) in entry.offers" :key="o.group.id" :class="{ 'is-best': i === 0 && entry.offers.length > 1 }">
              <td>
                <div class="pms-group">
                  <b>{{ o.group.name }}</b>
                  <em v-if="i === 0 && entry.offers.length > 1" class="tag-best">{{ t('hao.plaza.cheapest') }}</em>
                  <em v-if="o.group.is_exclusive" class="tag">{{ t('hao.plaza.exclusive') }}</em>
                  <em v-if="o.group.subscription_type === 'subscription'" class="tag">{{ t('hao.plaza.subscription') }}</em>
                  <em v-if="o.tiered" class="tag">{{ t('hao.plaza.tiered') }}</em>
                  <em v-if="o.timeVaries" class="tag tag-warn">{{ t('hao.plaza.timeVaries') }}</em>
                </div>
              </td>
              <td class="num rate">{{ formatRate(o.rate) }}x</td>
              <template v-if="isToken">
                <td class="num strong">{{ money(o.input) }}</td>
                <td class="num strong">{{ money(o.output) }}</td>
                <td class="num">{{ money(o.cacheRead) }}</td>
                <td class="num">{{ money(o.cacheWrite) }}</td>
              </template>
              <td v-else class="num strong">{{ money(o.unit, 1) }}<small>{{ unitSuffix }}</small></td>
              <td class="go">
                <button type="button" class="pms-link" :title="t('hao.plaza.viewGroup')" @click="$emit('showGroup', o.group.id)">
                  <Icon name="chevronRight" size="xs" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <ul class="pms-notes">
        <li>{{ t('hao.plaza.noteUnit') }}<template v-if="isToken"> {{ t('hao.plaza.perMillion') }}</template></li>
        <li v-if="hasTiered">{{ t('hao.plaza.noteTiered') }}</li>
        <li v-if="hasTime">{{ t('hao.plaza.noteTime') }}</li>
      </ul>
    </div>
  </BaseDialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseDialog from '@/components/common/BaseDialog.vue'
import Icon from '@/components/icons/Icon.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { useClipboard } from '@/composables/useClipboard'
import { formatScaled } from '@/utils/pricing'
import { platformLabel } from '@/utils/platformColors'
import { BILLING_MODE_IMAGE, BILLING_MODE_TOKEN } from '@/constants/channel'
import type { PlazaCatalogEntry } from '@/utils/plazaCatalog'
import type { GroupPlatform } from '@/types'

const props = defineProps<{ entry: PlazaCatalogEntry | null }>()
defineEmits<{ close: []; showGroup: [groupId: number] }>()

const { t } = useI18n()
const { copyToClipboard } = useClipboard()

const isToken = computed(() => props.entry?.mode === BILLING_MODE_TOKEN)
const unitSuffix = computed(() =>
  props.entry?.mode === BILLING_MODE_IMAGE ? t('hao.plaza.perImage') : t('hao.plaza.perRequest')
)
const hasTiered = computed(() => props.entry?.offers.some((o) => o.tiered) ?? false)
const hasTime = computed(() => props.entry?.offers.some((o) => o.timeVaries) ?? false)

function money(v: number | null | undefined, scale = 1_000_000): string {
  return v == null ? '—' : formatScaled(v, scale, 2)
}
function formatRate(r: number): string {
  return String(Math.round(r * 1000) / 1000)
}

const officialText = computed(() => {
  const o = props.entry?.official
  if (!o || !isToken.value || o.input_price == null || o.output_price == null) return ''
  return `${money(o.input_price)} / ${money(o.output_price)}`
})

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  if (!props.entry) return
  const ok = await copyToClipboard(props.entry.name)
  if (ok === false) return
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1500)
}
watch(() => props.entry?.key, () => (copied.value = false))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.pms {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.pms-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}
.pms-pf {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #3a3a3c;
}
.pms-official {
  font-size: 13px;
  color: #6e6e73;
  font-variant-numeric: tabular-nums;
}
.pms-official small {
  margin-left: 4px;
  color: #a1a1a6;
}
.pms-copy {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  background: #0071e3;
  transition: background 0.2s ease;
}
.pms-copy:hover {
  background: #0077ed;
}

.pms-table-wrap {
  overflow-x: auto;
  border-radius: 16px;
  border: 1px solid rgba(0, 0, 0, 0.06);
}
.pms-table {
  width: 100%;
  min-width: 620px;
  border-collapse: collapse;
  font-size: 13px;
}
.pms-table th {
  padding: 10px 14px;
  font-size: 11px;
  font-weight: 600;
  text-align: left;
  color: #8e8e93;
  background: #fafafb;
  border-bottom: 1px solid #f0f0f2;
}
.pms-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #f4f4f6;
  color: #3a3a3c;
  vertical-align: middle;
}
.pms-table tr:last-child td {
  border-bottom: none;
}
.pms-table .num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.pms-table .strong {
  font-weight: 700;
  color: #1d1d1f;
}
.pms-table .rate {
  font-weight: 700;
  color: #0071e3;
}
.pms-table td small {
  margin-left: 2px;
  font-weight: 400;
  color: #8e8e93;
}
.pms-table tr.is-best td {
  background: rgba(0, 113, 227, 0.04);
}
.pms-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.pms-group b {
  font-weight: 600;
  color: #1d1d1f;
}
.pms-group em {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-style: normal;
  font-weight: 600;
  color: #6e6e73;
  background: #f2f2f4;
}
.pms-group em.tag-best {
  color: #fff;
  background: #0071e3;
}
.pms-group em.tag-warn {
  color: #b25000;
  background: rgba(255, 159, 10, 0.14);
}
.go {
  width: 36px;
  text-align: right;
}
.pms-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  color: #a1a1a6;
}
.pms-link:hover {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.08);
}
.pms-notes {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-left: 16px;
  list-style: disc;
  font-size: 12px;
  color: #8e8e93;
}
</style>
