import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import InfiniteCanvasView from '../InfiniteCanvasView.vue'
import { CANVAS_HANDOFF_KEY } from '@/utils/canvasHandoff'

const { list, fetchPublicSettings, showWarning } = vi.hoisted(() => ({
  list: vi.fn(),
  fetchPublicSettings: vi.fn(),
  showWarning: vi.fn()
}))

vi.mock('@/api/keys', () => ({ keysAPI: { list } }))
vi.mock('@/stores/app', () => ({
  useAppStore: () => ({ fetchPublicSettings, showWarning })
}))
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key: string) => key }) }
})

function key(id: number, name: string, status: string, group?: { name: string; platform: string }) {
  return { id, name, key: `sk-test-${id}-abcdefgh`, status, group }
}

function mountView() {
  return mount(InfiniteCanvasView, {
    global: {
      stubs: {
        AppLayout: { template: '<div><slot /></div>' },
        HaoPageHead: true,
        Icon: true,
        PlatformIcon: true,
        LoadingSpinner: true,
        RouterLink: { template: '<a><slot /></a>' }
      }
    }
  })
}

describe('InfiniteCanvasView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    fetchPublicSettings.mockResolvedValue({ api_base_url: 'https://api.hao.test/v1' })
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('preselects the first usable key and hands it to the canvas', async () => {
    list.mockResolvedValue({
      items: [key(1, 'old', 'inactive'), key(2, '生图', 'active', { name: 'GPT 畅用', platform: 'openai' })],
      total: 2
    })
    const open = vi.spyOn(window, 'open').mockReturnValue({ opener: {} } as unknown as Window)
    const wrapper = mountView()
    await flushPromises()

    const labels = wrapper.findAll('.cv-key')
    expect(labels).toHaveLength(2)
    expect(labels[0].classes()).toContain('is-on')
    expect(labels[1].classes()).toContain('is-off')

    await wrapper.get('[data-test="canvas-enter"]').trigger('click')
    await flushPromises()

    expect(open).toHaveBeenCalledWith('/studio/', '_blank')
    const handoff = JSON.parse(localStorage.getItem(CANVAS_HANDOFF_KEY)!)
    expect(handoff).toMatchObject({ baseUrl: 'https://api.hao.test', apiKey: 'sk-test-2-abcdefgh', keyName: '生图' })
    expect(typeof handoff.ts).toBe('number')
  })

  it('removes the handoff when the browser blocks the new tab', async () => {
    list.mockResolvedValue({ items: [key(3, 'k', 'active')], total: 1 })
    vi.spyOn(window, 'open').mockReturnValue(null)
    const wrapper = mountView()
    await flushPromises()
    await wrapper.get('[data-test="canvas-enter"]').trigger('click')
    await flushPromises()

    expect(localStorage.getItem(CANVAS_HANDOFF_KEY)).toBeNull()
    expect(showWarning).toHaveBeenCalledWith('hao.canvas.popupBlocked')
  })

  it('shows the create-key prompt when there are no keys and keeps enter disabled', async () => {
    list.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-test="canvas-no-keys"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="canvas-enter"]').attributes('disabled')).toBeDefined()
  })

  it('opens the canvas directly without writing a key', async () => {
    list.mockResolvedValue({ items: [], total: 0 })
    const open = vi.spyOn(window, 'open').mockReturnValue({ opener: {} } as unknown as Window)
    const wrapper = mountView()
    await flushPromises()
    await wrapper.get('[data-test="canvas-enter-direct"]').trigger('click')
    expect(open).toHaveBeenCalledWith('/studio/', '_blank')
    expect(localStorage.getItem(CANVAS_HANDOFF_KEY)).toBeNull()
  })
})
