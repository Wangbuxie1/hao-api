import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const getDashboardStats = vi.fn()
const getDashboardTrend = vi.fn()
const getDashboardModels = vi.fn()
const getByDateRange = vi.fn()

vi.mock('@/api/usage', () => ({
  usageAPI: {
    getDashboardStats: (...a: unknown[]) => getDashboardStats(...a),
    getDashboardTrend: (...a: unknown[]) => getDashboardTrend(...a),
    getDashboardModels: (...a: unknown[]) => getDashboardModels(...a),
    getByDateRange: (...a: unknown[]) => getByDateRange(...a)
  }
}))
vi.mock('@/api/user', () => ({
  getMyPlatformQuotas: vi.fn().mockResolvedValue({
    platform_quotas: [{ platform: 'anthropic', daily_limit_usd: 10, weekly_limit_usd: null, monthly_limit_usd: null, daily_usage_usd: 8.2, weekly_usage_usd: 0, monthly_usage_usd: 0 }]
  })
}))
vi.mock('@/stores/auth', () => ({
  useAuthStore: () => ({
    user: { username: 'beautiful', email: 'b@example.com', balance: 42.18 },
    isSimpleMode: false,
    refreshUser: vi.fn().mockResolvedValue(undefined)
  })
}))
vi.mock('@/stores', () => ({
  useAppStore: () => ({ siteName: '豪API', apiBaseUrl: 'https://api.example.com' })
}))
vi.mock('@/utils/featureFlags', () => ({
  FeatureFlags: { payment: 'payment', affiliate: 'affiliate' },
  isFeatureFlagEnabled: () => true
}))
vi.mock('@/composables/useBatchImageAccess', () => ({
  useBatchImageAccess: () => ({ canUseBatchImage: ref(false), refreshBatchImageAccess: vi.fn() })
}))
vi.mock('vue-i18n', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-i18n')>()
  return {
    ...actual,
    useI18n: () => ({ t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key) })
  }
})

import DashboardView from '../DashboardView.vue'

const baseStats = {
  total_api_keys: 3,
  active_api_keys: 2,
  total_requests: 4862,
  total_input_tokens: 0,
  total_output_tokens: 0,
  total_cache_creation_tokens: 0,
  total_cache_read_tokens: 0,
  total_tokens: 48_600_000,
  total_cost: 78.88,
  total_actual_cost: 63.1,
  today_requests: 128,
  today_input_tokens: 920_000,
  today_output_tokens: 210_000,
  today_cache_creation_tokens: 50_000,
  today_cache_read_tokens: 60_000,
  today_tokens: 1_240_000,
  today_cost: 2.4,
  today_actual_cost: 1.92,
  average_duration_ms: 2310,
  rpm: 42,
  tpm: 18200,
  by_platform: [{ platform: 'anthropic', total_requests: 1, total_tokens: 1, total_actual_cost: 1, today_requests: 84, today_tokens: 810_000, today_actual_cost: 1.3 }]
}

function mountView() {
  return mount(DashboardView, {
    global: {
      stubs: {
        AppLayout: { template: '<div><slot /></div>' },
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        LoadingSpinner: true
      }
    }
  })
}

describe('豪API 用户首页', () => {
  beforeEach(() => {
    getDashboardTrend.mockResolvedValue({
      trend: [
        { date: '2026-12-15', requests: 700, total_tokens: 7_400_000, actual_cost: 11, input_tokens: 0, output_tokens: 0, cache_creation_tokens: 0, cache_read_tokens: 0, cost: 12 },
        { date: '2026-12-16', requests: 840, total_tokens: 7_440_000, actual_cost: 11.5, input_tokens: 0, output_tokens: 0, cache_creation_tokens: 0, cache_read_tokens: 0, cost: 13 }
      ]
    })
    getDashboardModels.mockResolvedValue({
      models: [{ model: 'claude-sonnet', requests: 1, total_tokens: 100, actual_cost: 1.02, cost: 1, input_tokens: 0, output_tokens: 0, cache_creation_tokens: 0, cache_read_tokens: 0 }]
    })
    getByDateRange.mockResolvedValue({
      items: [{ id: 1, model: 'claude-sonnet', created_at: new Date().toISOString(), actual_cost: 0.0214, input_tokens: 8000, output_tokens: 100, cache_creation_tokens: 0, cache_read_tokens: 0, api_key: { name: '团队开发' } }]
    })
  })

  it('老用户：显示黑卡、今天、趋势图、各平台、最近调用', async () => {
    getDashboardStats.mockResolvedValue(baseStats)
    const wrapper = mountView()
    await flushPromises()
    const html = wrapper.html()
    expect(wrapper.find('.bcard').exists()).toBe(true)
    expect(wrapper.find('.today').exists()).toBe(true)
    expect(wrapper.find('.hao-chart svg').exists()).toBe(true)
    expect(html).toContain('hao.dash.savedA')
    expect(html).toContain('claude-sonnet')
    expect(html).toContain('团队开发')
    expect(html).toContain('BEAUTIFUL')
    expect(wrapper.find('.q.warn').exists()).toBe(true)
    expect(wrapper.find('a[href="/purchase"]').exists()).toBe(true)
    expect(wrapper.find('.steps3').exists()).toBe(false)
  })

  it('新用户：显示三步开始和接口地址，没有今天卡片', async () => {
    getDashboardStats.mockResolvedValue({ ...baseStats, total_requests: 0, total_api_keys: 0, active_api_keys: 0, today_cost: 0, today_actual_cost: 0, by_platform: [] })
    getDashboardTrend.mockResolvedValue({ trend: [] })
    getDashboardModels.mockResolvedValue({ models: [] })
    getByDateRange.mockResolvedValue({ items: [] })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('.steps3').exists()).toBe(true)
    expect(wrapper.find('.today').exists()).toBe(false)
    expect(wrapper.html()).toContain('https://api.example.com')
    expect(wrapper.html()).toContain('hao.dash.emptyTrendTitle')
  })

  it('切换到“今天”时按小时取数据', async () => {
    getDashboardStats.mockResolvedValue(baseStats)
    const wrapper = mountView()
    await flushPromises()
    const todayBtn = wrapper.findAll('.seg button').find((b) => b.text() === 'hao.dash.range1')
    await todayBtn!.trigger('click')
    expect(getDashboardTrend).toHaveBeenLastCalledWith(expect.objectContaining({ granularity: 'hour' }))
  })
})
