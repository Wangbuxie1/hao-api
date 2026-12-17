import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ModelPlazaContent from '../ModelPlazaContent.vue'
import type { ModelPlazaGroup, ModelPlazaResponse, PlazaModel } from '@/api/modelPlaza'

vi.mock('@/composables/useClipboard', () => ({ useClipboard: () => ({ copyToClipboard: vi.fn().mockResolvedValue(true) }) }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ isAuthenticated: true }) }))
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key: string) => key }) }
})

const model = (name: string, platform: string): PlazaModel => ({
  name,
  platform,
  pricing: {
    billing_mode: 'token',
    input_price: 1e-6,
    output_price: 2e-6,
    cache_write_price: null,
    cache_read_price: null,
    image_input_price: null,
    image_output_price: null,
    per_request_price: null,
    intervals: []
  },
  official_pricing: null
})

const group = (id: number, name: string, platform: string, rate: number, models: PlazaModel[]): ModelPlazaGroup => ({
  id,
  name,
  description: '',
  platform,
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
  models
})

const response: ModelPlazaResponse = {
  description: '',
  groups: [
    group(1, 'Claude 尊享', 'anthropic', 1, [model('claude-a', 'anthropic'), model('claude-b', 'anthropic')]),
    group(2, 'Claude 特价', 'anthropic', 0.5, [model('claude-a', 'anthropic')]),
    group(3, 'GPT 畅用', 'openai', 0.8, [model('gpt-x', 'openai')])
  ]
}

function mountIt() {
  return mount(ModelPlazaContent, {
    props: { response, loading: false },
    global: {
      stubs: {
        HaoPageHead: true,
        Icon: true,
        PlatformIcon: true,
        LoadingSpinner: true,
        PlazaGroupSection: { props: ['group'], template: '<section class="stub-group">{{ group.name }}</section>' },
        PlazaModelSheet: { props: ['entry'], template: '<div class="stub-sheet">{{ entry ? entry.name : "" }}</div>' }
      }
    }
  })
}

describe('ModelPlazaContent', () => {
  it('按模型看：同名模型合成一张卡片，按平台分节', () => {
    const w = mountIt()
    expect(w.findAll('[data-test="plaza-model-section"]')).toHaveLength(2)
    expect(w.findAll('[data-test="plaza-model-card"]')).toHaveLength(3)
  })

  it('搜索只留命中的模型', async () => {
    const w = mountIt()
    await w.find('[data-test="plaza-search"]').setValue('gpt')
    const cards = w.findAll('[data-test="plaza-model-card"]')
    expect(cards).toHaveLength(1)
    expect(cards[0].text()).toContain('gpt-x')
  })

  it('点卡片打开详情', async () => {
    const w = mountIt()
    await w.findAll('[data-test="plaza-model-card"]')[0].trigger('click')
    expect(w.find('.stub-sheet').text()).not.toBe('')
  })

  it('切到按分组：按倍率从低到高列出分组', async () => {
    const w = mountIt()
    await w.find('[data-test="plaza-view-group"]').trigger('click')
    expect(w.findAll('.stub-group').map((s) => s.text())).toEqual(['Claude 特价', 'GPT 畅用', 'Claude 尊享'])
  })
})
