import { Volume } from '../value-objects/volume'

export interface AudioTrack {
  fileName: string
  location: string
}

export interface AudioChannelProps {
  track?: AudioTrack
  playlist?: AudioTrack[]
  currentTrackIndex?: number
  playing?: boolean
  volume?: Volume
  loop?: boolean
}

export class AudioChannel {
  readonly playlist: readonly AudioTrack[]
  readonly currentTrackIndex: number
  readonly playing: boolean
  readonly volume: Volume
  readonly loop: boolean

  private constructor(props: {
    playlist: readonly AudioTrack[]
    currentTrackIndex: number
    playing: boolean
    volume: Volume
    loop: boolean
  }) {
    this.playlist = props.playlist
    this.currentTrackIndex = props.currentTrackIndex
    this.playing = props.playing
    this.volume = props.volume
    this.loop = props.loop
  }

  get track(): AudioTrack | undefined {
    if (this.playlist.length === 0) return undefined
    return this.playlist[this.currentTrackIndex] ?? this.playlist[0]
  }

  static create(props: AudioChannelProps = {}): AudioChannel {
    const initialPlaylist =
      props.playlist && props.playlist.length > 0
        ? props.playlist.map(normalizeTrack)
        : props.track
          ? [normalizeTrack(props.track)]
          : []

    const safeIndex =
      initialPlaylist.length === 0
        ? 0
        : Math.min(Math.max(0, props.currentTrackIndex ?? 0), initialPlaylist.length - 1)

    return new AudioChannel({
      playlist: Object.freeze(initialPlaylist),
      currentTrackIndex: safeIndex,
      playing: initialPlaylist.length > 0 ? (props.playing ?? false) : false,
      volume: props.volume ?? Volume.create(80),
      loop: props.loop ?? true,
    })
  }

  assignTrack(track: AudioTrack): AudioChannel {
    const normalized = normalizeTrack(track)
    return new AudioChannel({
      playlist: Object.freeze([normalized]),
      currentTrackIndex: 0,
      playing: false,
      volume: this.volume,
      loop: this.loop,
    })
  }

  addTracks(tracks: AudioTrack[]): AudioChannel {
    if (tracks.length === 0) return this
    const nextPlaylist = [...this.playlist, ...tracks.map(normalizeTrack)]
    return new AudioChannel({
      playlist: Object.freeze(nextPlaylist),
      currentTrackIndex: this.currentTrackIndex,
      playing: this.playing,
      volume: this.volume,
      loop: this.loop,
    })
  }

  replaceTrackLocation(oldLocation: string, nextTrack: AudioTrack): AudioChannel {
    const normalized = normalizeTrack(nextTrack)
    let changed = false
    const nextPlaylist = this.playlist.map((item) => {
      if (item.location !== oldLocation) return item
      changed = true
      return normalized
    })
    if (!changed) return this
    return new AudioChannel({
      playlist: Object.freeze(nextPlaylist),
      currentTrackIndex: this.currentTrackIndex,
      playing: this.playing,
      volume: this.volume,
      loop: this.loop,
    })
  }

  removeTrack(index: number): AudioChannel {
    if (index < 0 || index >= this.playlist.length) return this
    const nextPlaylist = this.playlist.filter((_, i) => i !== index)
    if (nextPlaylist.length === 0) {
      return new AudioChannel({
        playlist: Object.freeze([]),
        currentTrackIndex: 0,
        playing: false,
        volume: this.volume,
        loop: this.loop,
      })
    }
    const nextIndex =
      index < this.currentTrackIndex
        ? this.currentTrackIndex - 1
        : Math.min(this.currentTrackIndex, nextPlaylist.length - 1)

    return new AudioChannel({
      playlist: Object.freeze(nextPlaylist),
      currentTrackIndex: nextIndex,
      playing: index === this.currentTrackIndex ? false : this.playing,
      volume: this.volume,
      loop: this.loop,
    })
  }

  selectTrack(index: number): AudioChannel {
    if (index < 0 || index >= this.playlist.length) return this
    return new AudioChannel({
      playlist: this.playlist,
      currentTrackIndex: index,
      playing: this.playing,
      volume: this.volume,
      loop: this.loop,
    })
  }

  nextTrack(): AudioChannel {
    if (this.playlist.length <= 1) return this
    const nextIndex = (this.currentTrackIndex + 1) % this.playlist.length
    return this.selectTrack(nextIndex)
  }

  previousTrack(): AudioChannel {
    if (this.playlist.length <= 1) return this
    const prevIndex = (this.currentTrackIndex - 1 + this.playlist.length) % this.playlist.length
    return this.selectTrack(prevIndex)
  }

  play(): AudioChannel {
    if (!this.track) {
      return this
    }
    return new AudioChannel({
      playlist: this.playlist,
      currentTrackIndex: this.currentTrackIndex,
      playing: true,
      volume: this.volume,
      loop: this.loop,
    })
  }

  pause(): AudioChannel {
    return new AudioChannel({
      playlist: this.playlist,
      currentTrackIndex: this.currentTrackIndex,
      playing: false,
      volume: this.volume,
      loop: this.loop,
    })
  }

  setVolume(volume: Volume): AudioChannel {
    return new AudioChannel({
      playlist: this.playlist,
      currentTrackIndex: this.currentTrackIndex,
      playing: this.playing,
      volume,
      loop: this.loop,
    })
  }

  setLoop(loop: boolean): AudioChannel {
    return new AudioChannel({
      playlist: this.playlist,
      currentTrackIndex: this.currentTrackIndex,
      playing: this.playing,
      volume: this.volume,
      loop,
    })
  }
}

function normalizeTrack(track: AudioTrack): AudioTrack {
  return {
    fileName: track.fileName.trim(),
    location: track.location.trim(),
  }
}
