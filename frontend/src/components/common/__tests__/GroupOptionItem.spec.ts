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

  it('有数据时显示状态和成功率，并按状态上色', () => {
    const pill = mountWith({ state: 'warning', errorRate: 0.031, ttftMs: 1200 }).get('[data-test="group-live-status"]')
    expect(pill.classes()).toContain('is-warning')
    expect(pill.text()).toContain('hao.gs.stateWarning')
    expect(pill.text()).toContain('96.9%')
  })

  it('数据不足时只显示状态', () => {
    const pill = mountWith({ state: 'unknown', errorRate: null, ttftMs: null }).get('[data-test="group-live-status"]')
    expect(pill.text()).toBe('hao.gs.stateUnknown')
  })
})
