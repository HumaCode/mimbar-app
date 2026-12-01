import { describe, expect, it } from 'vitest'
import { AudioChannel } from '@/domain/entities/audio-channel'

describe('AudioChannel Playlist', () => {
  it('menambah lagu ke playlist, berpindah lagu, dan menghapus lagu dengan indeks aman', () => {
    let channel = AudioChannel.create()
    channel = channel.addTracks([
      { fileName: 'indonesia-raya.mp3', location: 'media://1' },
      { fileName: 'bagimu-negeri.mp3', location: 'media://2' },
      { fileName: 'mengheningkan-cipta.mp3', location: 'media://3' },
    ])

    expect(channel.playlist).toHaveLength(3)
    expect(channel.currentTrackIndex).toBe(0)
    expect(channel.track?.fileName).toBe('indonesia-raya.mp3')

    channel = channel.nextTrack()
    expect(channel.currentTrackIndex).toBe(1)
    expect(channel.track?.fileName).toBe('bagimu-negeri.mp3')

    channel = channel.previousTrack()
    expect(channel.currentTrackIndex).toBe(0)

    channel = channel.previousTrack()
    expect(channel.currentTrackIndex).toBe(2)

    channel = channel.removeTrack(2)
    expect(channel.playlist).toHaveLength(2)
    expect(channel.currentTrackIndex).toBe(1)
  })
})

