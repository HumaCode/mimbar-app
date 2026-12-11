import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppContainer } from '@/composition-root'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import { MediaSource } from '@/domain/value-objects/media-source'
import { SlotId } from '@/domain/value-objects/slot-id'
import { createStageStore } from '@/presentation/store/stage.store'

type Resolved = { fileName: string; location: string; mediaType: 'video' | 'image' | 'pdf' }

function setup() {
  let finish: (value: Resolved) => void = () => undefined
  const resolveMediaLink = vi.fn(
    () =>
      new Promise<Resolved>((resolve) => {
        finish = resolve
      }),
  )
  vi.stubGlobal('window', {
    location: { search: '' },
    mimbarApi: {
      resolveMediaLink,
      onMediaLinkProgress: () => () => undefined,
      syncOutputState: () => undefined,
    },
  })
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })

  const container = {
    audioEngine: { setOnTrackEnded: () => undefined },
    mediaPlayer: { load: vi.fn(async () => undefined) },
    layoutCalculator: new ColumnsLayoutCalculator(),
  } as unknown as AppContainer

  const store = createStageStore(container)
  return { store, finish: (v: Resolved) => finish(v) }
}

const downloaded: Resolved = {
  fileName: 'TikTok [tiktok-1].mp4',
  location: 'media://local/file?path=tiktok.mp4',
  mediaType: 'video',
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('assignMediaFromLink', () => {
  it('memasang hasil unduhan bila slot tidak berubah', async () => {
    const { store, finish } = setup()
    const slotId = store.getState().stage.slots[0].id.value

    const pending = store.getState().assignMediaFromLink(slotId, 'https://tiktok.com/x')
    finish(downloaded)

    expect(await pending).toBe(true)
    expect(store.getState().stage.slots[0].media?.location).toBe(downloaded.location)
  })

  it('tidak menimpa materi yang dipilih operator selama unduhan berjalan', async () => {
    const { store, finish } = setup()
    const slotId = store.getState().stage.slots[0].id.value

    const pending = store.getState().assignMediaFromLink(slotId, 'https://tiktok.com/x')

    const local = MediaSource.create({
      type: 'pdf',
      fileName: 'paparan.pdf',
      location: 'media://local/file?path=paparan.pdf',
    })
    store.setState({ stage: store.getState().stage.assignMedia(SlotId.create(slotId), local) })

    finish(downloaded)

    expect(await pending).toBe(false)
    expect(store.getState().stage.slots[0].media?.location).toBe(local.location)
    expect(store.getState().errorMessage).toBeNull()
    expect(store.getState().slotLinkTasks[slotId]).toBeUndefined()
  })
})
