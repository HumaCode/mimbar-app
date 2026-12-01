import { Volume } from '../value-objects/volume'

export interface AudioTrack {
  fileName: string
  location: string
}

export interface AudioChannelProps {
  track?: AudioTrack
  playing?: boolean
  volume?: Volume
  loop?: boolean
}

export class AudioChannel {
  readonly track?: AudioTrack
  readonly playing: boolean
  readonly volume: Volume
  readonly loop: boolean

  private constructor(props: Required<Omit<AudioChannelProps, 'track'>> & { track?: AudioTrack }) {
    this.track = props.track
    this.playing = props.playing
    this.volume = props.volume
    this.loop = props.loop
  }

  static create(props: AudioChannelProps = {}): AudioChannel {
    return new AudioChannel({
      track: props.track,
      playing: props.track ? (props.playing ?? false) : false,
      volume: props.volume ?? Volume.create(80),
      loop: props.loop ?? true,
    })
  }

  assignTrack(track: AudioTrack): AudioChannel {
    return new AudioChannel({
      track: {
        fileName: track.fileName.trim(),
        location: track.location.trim(),
      },
      playing: false,
      volume: this.volume,
      loop: this.loop,
    })
  }

  play(): AudioChannel {
    if (!this.track) {
      return this
    }
    return new AudioChannel({
      track: this.track,
      playing: true,
      volume: this.volume,
      loop: this.loop,
    })
  }

  pause(): AudioChannel {
    return new AudioChannel({
      track: this.track,
      playing: false,
      volume: this.volume,
      loop: this.loop,
    })
  }

  setVolume(volume: Volume): AudioChannel {
    return new AudioChannel({
      track: this.track,
      playing: this.playing,
      volume,
      loop: this.loop,
    })
  }

  setLoop(loop: boolean): AudioChannel {
    return new AudioChannel({
      track: this.track,
      playing: this.playing,
      volume: this.volume,
      loop,
    })
  }
}

