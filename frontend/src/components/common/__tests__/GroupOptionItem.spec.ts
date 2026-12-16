import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import GroupOptionItem from '../GroupOptionItem.vue'

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key }),
  }
})

vi.mock('@/stores/app', () => ({
  useAppStore: () => ({ cachedPublicSettings: null }),
}))

describe('GroupOptionItem description layout', () => {
  it('applies multiline and overflow-safe text styles', () => {
    const description = 'First section\nvery-long-unbroken-description-value-that-must-not-overflow'
    const wrapper = mount(GroupOptionItem, {
      props: {
        name: 'Example group',
        platform: 'openai',
        description,
      },
      global: {
        stubs: {
          GroupBadge: true,
        },
      },
    })

    const descriptionElement = wrapper
      .findAll('span')
      .find((element) => element.text() === description)

    expect(descriptionElement).toBeDefined()
    expect(descriptionElement?.classes()).toContain('whitespace-pre-line')
    expect(descriptionElement?.classes()).toContain('[overflow-wrap:anywhere]')
    expect(descriptionElement?.classes()).toContain('line-clamp-3')
    expect(wrapper.find('[title]').attributes('title')).toBe(description)
  })
})

describe('GroupOptionItem live status', () => {
  const mountWith = (liveStatus: unknown) =>
    mount(GroupOptionItem, {
      props: { name: 'G', platform: 'anthropic', liveStatus: liveStatus as never },
      global: { stubs: { GroupBadge: true } },
    })

  it('不传状态时不显示', () => {
    expect(mountWith(null).find('[data-test="group-live-status"]').exists()).toBe(false)
  })

  it('有数据时显示状态、可用率、缓存命中和时间线', () => {
    const wrapper = mountWith({
      state: 'warning',
      errorRate: 0.031,
      ttftMs: 1200,
      cacheRate: 0.78,
      bars: [{ state: 'healthy' }, { state: 'warning' }],
      healthyShare: 0.5,
    })
    const pill = wrapper.get('[data-test="group-live-status"]')
    expect(pill.classes()).toContain('is-warning')
    expect(pill.text()).toBe('hao.gs.stateWarning')
    const detail = wrapper.get('[data-test="group-live-detail"]')
    expect(detail.text()).toContain('96.9%')
    expect(detail.text()).toContain('78')
    expect(detail.findAll('.hao-live-bars span')).toHaveLength(2)
  })

  it('数据不足时数字显示为横线', () => {
    const wrapper = mountWith({ state: 'unknown', errorRate: null, ttftMs: null, cacheRate: null, bars: [], healthyShare: null })
    expect(wrapper.get('[data-test="group-live-status"]').text()).toBe('hao.gs.stateUnknown')
    expect(wrapper.get('[data-test="group-live-detail"]').text()).toContain('—')
  })
})
