// 豪API 二开：模型广场“按模型看”的数据整理。
// 后端按分组返回模型价目，这里把同名模型合并成一张卡片，并算出每个分组的实付价，
// 计算口径和原版价目表（PlazaModelPricingTable）一致：
//   实付单价 = 渠道单价 × 生效倍率；生效倍率 = 用户专属倍率 ?? 分组倍率；
//   图片 / 视频模型在分组开了独立倍率时改用独立倍率；
//   有上下文阶梯时取最低一档，卡片上标“起”。
// 高峰倍率、分时倍率都不算进来（价目表也是标准时段价），只在详情里提示。

import { resolveIntervalPrices } from '@/utils/pricing'
import {
  BILLING_MODE_IMAGE,
  BILLING_MODE_TOKEN,
  BILLING_MODE_VIDEO,
  type BillingMode
} from '@/constants/channel'
import type { ModelPlazaGroup, PlazaModel, PlazaOfficialPricing } from '@/api/modelPlaza'

export interface PlazaOffer {
  group: ModelPlazaGroup
  model: PlazaModel
  /** 这个模型在这个分组里的生效倍率。 */
  rate: number
  /** token 计费：每个 token 的实付价（已乘倍率，最低一档）。 */
  input: number | null
  output: number | null
  cacheRead: number | null
  cacheWrite: number | null
  /** 按张 / 按次计费：每张或每次的实付价（已乘倍率，最低一档）。 */
  unit: number | null
  /** 有多档价格（阶梯）时为 true，展示的是最低一档。 */
  tiered: boolean
  /** 分组开了高峰倍率，或模型配了分时倍率。 */
  timeVaries: boolean
}

export interface PlazaCatalogEntry {
  key: string
  name: string
  platform: string
  mode: BillingMode
  /** 按实付价从低到高。 */
  offers: PlazaOffer[]
  official: PlazaOfficialPricing | null
  /** 最便宜的那个分组。 */
  best: PlazaOffer
  /** 和官方价比便宜多少（0~1），算不出来或不便宜时为 null。 */
  saving: number | null
}

export function plazaBillingMode(m: PlazaModel): BillingMode {
  return (m.pricing?.billing_mode || BILLING_MODE_TOKEN) as BillingMode
}

export function plazaGroupRate(g: ModelPlazaGroup): number {
  return g.user_rate_multiplier ?? g.rate_multiplier
}

/** 和价目表 requestRate 同口径。 */
export function plazaModelRate(g: ModelPlazaGroup, m: PlazaModel): number {
  const mode = plazaBillingMode(m)
  if (mode === BILLING_MODE_VIDEO && g.video_rate_independent) return Math.max(0, g.video_rate_multiplier ?? 1)
  if (mode === BILLING_MODE_IMAGE && g.image_rate_independent) return g.image_rate_multiplier ?? 1
  return plazaGroupRate(g)
}

const times = (v: number | null | undefined, rate: number) => (v == null ? null : v * rate)

export function buildPlazaOffer(g: ModelPlazaGroup, m: PlazaModel): PlazaOffer {
  const rate = plazaModelRate(g, m)
  const p = m.pricing
  const mode = plazaBillingMode(m)
  const timeVaries = !!g.peak_rate_enabled || (m.time_pricing?.periods?.length ?? 0) > 0
  if (!p) {
    return { group: g, model: m, rate, input: null, output: null, cacheRead: null, cacheWrite: null, unit: null, tiered: false, timeVaries }
  }
  if (mode === BILLING_MODE_TOKEN) {
    const tiers = [...(p.intervals ?? [])].sort((a, b) => a.min_tokens - b.min_tokens)
    const first = tiers.length ? resolveIntervalPrices(tiers[0], p) : p
    return {
      group: g,
      model: m,
      rate,
      input: times(first.input_price, rate),
      output: times(first.output_price, rate),
      cacheRead: times(first.cache_read_price, rate),
      cacheWrite: times(first.cache_write_price, rate),
      unit: null,
      tiered: tiers.length > 1,
      timeVaries
    }
  }
  const unitTiers = (p.intervals ?? []).filter((iv) => iv.per_request_price != null)
  const unitBase = unitTiers.length
    ? Math.min(...unitTiers.map((iv) => iv.per_request_price as number))
    : p.per_request_price
  return {
    group: g,
    model: m,
    rate,
    input: null,
    output: null,
    cacheRead: null,
    cacheWrite: null,
    unit: times(unitBase, rate),
    tiered: unitTiers.length > 1,
    timeVaries
  }
}

/** 排序用的价格：token 看输入 + 输出，按次看单价；没价格的排最后。 */
export function plazaOfferCost(o: PlazaOffer): number {
  if (o.unit != null) return o.unit
  if (o.input == null && o.output == null) return Number.POSITIVE_INFINITY
  return (o.input ?? 0) + (o.output ?? 0)
}

function savingOf(best: PlazaOffer, official: PlazaOfficialPricing | null): number | null {
  if (!official || best.unit != null) return null
  const { input_price: oi, output_price: oo } = official
  if (oi == null || oo == null || best.input == null || best.output == null) return null
  const base = oi + oo
  if (base <= 0) return null
  const s = 1 - (best.input + best.output) / base
  return s >= 0.01 ? s : null
}

/** 把分组价目合并成按模型的清单；同平台同名模型算一个。 */
export function buildPlazaCatalog(groups: ModelPlazaGroup[]): PlazaCatalogEntry[] {
  const map = new Map<string, { name: string; platform: string; mode: BillingMode; offers: PlazaOffer[]; official: PlazaOfficialPricing | null }>()
  for (const g of groups) {
    for (const m of g.models) {
      const platform = m.platform || g.platform
      const key = `${platform}:${m.name}`
      let e = map.get(key)
      if (!e) {
        e = { name: m.name, platform, mode: plazaBillingMode(m), offers: [], official: null }
        map.set(key, e)
      }
      e.official = e.official ?? m.official_pricing ?? null
      e.offers.push(buildPlazaOffer(g, m))
    }
  }
  return [...map.entries()].map(([key, e]) => {
    const offers = [...e.offers].sort(
      (a, b) => plazaOfferCost(a) - plazaOfferCost(b) || a.group.name.localeCompare(b.group.name)
    )
    return { key, ...e, offers, best: offers[0], saving: savingOf(offers[0], e.official) }
  })
}

/**
 * 平台内的展示顺序：按 token 计费的在前，旗舰（官方输出价高）在前，同价按名称倒序（新版本在前）。
 * 和原版价目表的顺序一致。
 */
export function sortPlazaCatalog(list: PlazaCatalogEntry[]): PlazaCatalogEntry[] {
  return [...list].sort((a, b) => {
    const ta = a.mode === BILLING_MODE_TOKEN
    const tb = b.mode === BILLING_MODE_TOKEN
    if (ta !== tb) return ta ? -1 : 1
    const pa = a.official?.output_price ?? null
    const pb = b.official?.output_price ?? null
    if (pa != null && pb != null && pa !== pb) return pb - pa
    if (pa != null && pb == null) return -1
    if (pa == null && pb != null) return 1
    return b.name.localeCompare(a.name)
  })
}
