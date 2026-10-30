import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio'

import { captureError } from '../monitoring'
import { EFFECTS, MUSIC, type MusicTrack, type SoundEffect } from './sources'
import { useSoundPrefs } from './store'

const MUSIC_VOLUME = 0.35
const FADE_MS = 450

const EFFECT_VOLUME: Record<SoundEffect, number> = {
  spin: 0.55,
  win: 0.7,
  tap: 0.35,
  add: 0.6,
  timer: 0.9,
  badge: 0.7,
  whoosh: 0.45,
  chop: 0.5,
  sizzle: 0.55,
}

let ready = false
const effects = new Map<SoundEffect, AudioPlayer>()
let music: AudioPlayer | null = null
let currentTrack: MusicTrack | null = null
let fadeTimer: ReturnType<typeof setInterval> | null = null

/** Plays alongside the user's own music and stays quiet when the phone is on silent */
export async function initSound() {
  if (ready) return
  ready = true
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
    })
  } catch (error) {
    captureError(error, { area: 'sound' })
  }
}

export function playEffect(name: SoundEffect) {
  if (!useSoundPrefs.getState().effects) return
  try {
    let player = effects.get(name)
    if (!player) {
      player = createAudioPlayer(EFFECTS[name])
      player.volume = EFFECT_VOLUME[name]
      effects.set(name, player)
    }
    void player.seekTo(0)
    player.play()
  } catch (error) {
    captureError(error, { area: 'sound' })
  }
}

export function stopEffect(name: SoundEffect) {
  effects.get(name)?.pause()
}

function fadeTo(target: number, done?: () => void) {
  if (fadeTimer) clearInterval(fadeTimer)
  const player = music
  if (!player) return done?.()
  const start = player.volume
  const steps = 9
  let step = 0
  fadeTimer = setInterval(() => {
    step += 1
    player.volume = start + ((target - start) * step) / steps
    if (step >= steps) {
      if (fadeTimer) clearInterval(fadeTimer)
      fadeTimer = null
      done?.()
    }
  }, FADE_MS / steps)
}

/** Cross-fades the looping background music to `track`; null fades it out */
export function playMusic(track: MusicTrack | null) {
  if (!useSoundPrefs.getState().music) track = null
  if (track === currentTrack) return
  currentTrack = track
  try {
    if (!track) {
      fadeTo(0, () => music?.pause())
      return
    }
    if (!music) {
      music = createAudioPlayer(MUSIC[track])
      music.loop = true
      music.volume = 0
      music.play()
      fadeTo(MUSIC_VOLUME)
      return
    }
    fadeTo(0, () => {
      if (!music || currentTrack !== track) return
      music.replace(MUSIC[track])
      music.loop = true
      music.play()
      fadeTo(MUSIC_VOLUME)
    })
  } catch (error) {
    captureError(error, { area: 'sound' })
  }
}
