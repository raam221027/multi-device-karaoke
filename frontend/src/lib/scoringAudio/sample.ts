import scoreUrl from '../../assets/VIDEOKE SCORE SOUND.mp3'
import { whenAudioReady } from './context'

/**
 * The real videoke score sound. The file has a second of silence in front and
 * its last hit lands at 10.5s, so play from START for LENGTH seconds.
 */
export const SAMPLE = { start: 1, length: 10 }

let buffer: AudioBuffer | null = null
let loading: Promise<AudioBuffer | null> | null = null

function load(ctx: AudioContext): Promise<AudioBuffer | null> {
  loading ??= fetch(scoreUrl)
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .then((b) => (buffer = b))
    .catch(() => null)
  return loading
}

// Fetch and decode it as soon as the screen taps to start, long before the first score.
whenAudioReady((ctx) => void load(ctx))

/** The decoded sound, or null if it isn't ready (the synthesized sounds cover for it). */
export const scoreSample = () => buffer
