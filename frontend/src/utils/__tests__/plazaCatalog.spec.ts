import { describe, expect, it } from 'vitest'
import { buildPlazaCatalog, sortPlazaCatalog } from '../plazaCatalog'
import type { ModelPlazaGroup, PlazaModel } from '@/api/modelPlaza'

const tok = (name: string, input: number, output: number, extra: Partial<PlazaModel> = {}): PlazaModel => ({
  name,
  platform: 'anthropic',
  pricing: {
    billing_mode: 'token',
    input_price: input,
    output_price: output,
    cache_write_price: null,
    cache_read_price: input / 10,
    image_input_price: null,
    image_output_price: null,
    per_request_price: null,
    intervals: []
  },
  official_pricing: { input_price: 3e-6, output_price: 15e-6, cache_write_price: null, cache_read_price: null },
  ...extra
})

const grp = (id: number, name: string, rate: number, models: PlazaModel[], extra: Partial<ModelPlazaGroup> = {}): ModelPlazaGroup => ({
  id,
  name,
  description: '',
  platform: 'anthropic',
  subscription_type: 'standard',
  rate_multiplier: rate,
  peak_rate_enabled: false,
  peak_start: '',
  peak_end: '',
  peak_rate_multiplier: 1,
  is_exclusive: false,
  image_rate_independent: false,
  image_rate_multiplier: 1,
  video_rate_independent: false,
  video_rate_multiplier: 1,
  long_context_pricing_enabled: false,
  models,
  ...extra
})

describe('buildPlazaCatalog', () => {
  it('同名模型合成一项，按实付价从低到高排分组，并算出比官方省多少', () => {
    const list = buildPlazaCatalog([
      grp(1, '尊享', 1, [tok('claude-x', 3e-6, 15e-6)]),
      grp(2, '特价', 0.5, [tok('claude-x', 3e-6, 15e-6)])
    ])
    expect(list).toHaveLength(1)
    const e = list[0]
    expect(e.offers.map((o) => o.group.name)).toEqual(['特价', '尊享'])
    expect(e.best.input).toBeCloseTo(1.5e-6)
    expect(e.best.output).toBeCloseTo(7.5e-6)
    expect(e.saving).toBeCloseTo(0.5)
  })

  it('用户专属倍率优先于分组倍率', () => {
    const [e] = buildPlazaCatalog([grp(1, 'A', 1, [tok('m', 2e-6, 4e-6)], { user_rate_multiplier: 0.25 })])
    expect(e.best.rate).toBe(0.25)
    expect(e.best.output).toBeCloseTo(1e-6)
  })

  it('图片模型在分组开了独立倍率时用独立倍率，并取最低一档单价', () => {
    const img: PlazaModel = {
      name: 'gpt-image',
      platform: 'openai',
      official_pricing: null,
      pricing: {
        billing_mode: 'image',
        input_price: null,
        output_price: null,
        cache_write_price: null,
        cache_read_price: null,
        image_input_price: null,
        image_output_price: null,
        per_request_price: 0.2,
        intervals: [
          { min_tokens: 0, max_tokens: 1, per_request_price: 0.1 },
          { min_tokens: 1, max_tokens: null, per_request_price: 0.3 }
        ] as never
      }
    }
    const [e] = buildPlazaCatalog([
      grp(1, 'G', 0.8, [img], { platform: 'openai', image_rate_independent: true, image_rate_multiplier: 2 })
    ])
    expect(e.mode).toBe('image')
    expect(e.best.rate).toBe(2)
    expect(e.best.unit).toBeCloseTo(0.2)
    expect(e.best.tiered).toBe(true)
    expect(e.saving).toBeNull()
  })

  it('有阶梯时取最低一档，高峰或分时标记出来', () => {
    const m = tok('long', 1e-6, 2e-6)
    m.pricing!.intervals = [
      { min_tokens: 200000, max_tokens: null, input_price: 2e-6, output_price: 4e-6 },
      { min_tokens: 0, max_tokens: 200000, input_price: 1e-6, output_price: 2e-6 }
    ] as never
    const [e] = buildPlazaCatalog([grp(1, 'G', 1, [m], { peak_rate_enabled: true })])
    expect(e.best.input).toBeCloseTo(1e-6)
    expect(e.best.tiered).toBe(true)
    expect(e.best.timeVaries).toBe(true)
  })

  it('不比官方便宜时不显示省多少', () => {
    const [e] = buildPlazaCatalog([grp(1, 'G', 1.2, [tok('m', 3e-6, 15e-6)])])
    expect(e.saving).toBeNull()
  })
})

describe('sortPlazaCatalog', () => {
  it('旗舰（官方输出价高）在前，按次计费的排最后', () => {
    const cheap = tok('small', 1e-6, 1e-6, { official_pricing: { input_price: 1e-6, output_price: 1e-6, cache_write_price: null, cache_read_price: null } })
    const big = tok('big', 1e-6, 1e-6, { official_pricing: { input_price: 5e-6, output_price: 75e-6, cache_write_price: null, cache_read_price: null } })
    const req = tok('req', 0, 0)
    req.pricing!.billing_mode = 'per_request' as never
    const list = sortPlazaCatalog(buildPlazaCatalog([grp(1, 'G', 1, [cheap, req, big])]))
    expect(list.map((e) => e.name)).toEqual(['big', 'small', 'req'])
  })
})
