import * as Speech from 'expo-speech'

const cache = new Map<string, VoiceMatch>()

/** The voice to use for a language, or `missing` when the phone has none for it */
export type VoiceMatch = { voice?: string; missing: boolean }

function score(voice: Speech.Voice, locale: string) {
  const id = voice.identifier.toLowerCase()
  let points = 0
  if (voice.language.toLowerCase().replace('_', '-') === locale.toLowerCase()) points += 4
  if (id.includes('premium')) points += 3
  if (voice.quality === Speech.VoiceQuality.Enhanced || id.includes('enhanced')) points += 2
  // Android network voices go silent offline, so keep to voices stored on the phone
  if (id.includes('network')) points -= 5
  if (id.includes('compact') || id.includes('eloquence')) points -= 2
  return points
}

/** Picks the most natural voice for `locale` from the voices the phone lists */
export function pickVoice(voices: readonly Speech.Voice[], locale: string): VoiceMatch {
  // Some Android engines list nothing until they have started; then let the system choose
  if (!voices.length) return { voice: undefined, missing: false }
  const prefix = (locale.split('-')[0] ?? locale).toLowerCase()
  const matching = voices.filter((voice) =>
    voice.language.toLowerCase().replace('_', '-').startsWith(prefix),
  )
  if (!matching.length) return { voice: undefined, missing: true }
  const [best] = [...matching].sort((a, b) => score(b, locale) - score(a, locale))
  return { voice: best?.identifier, missing: false }
}

/** The most natural voice installed for `locale` */
export async function findVoice(locale: string): Promise<VoiceMatch> {
  const cached = cache.get(locale)
  if (cached) return cached
  try {
    const voices = await Speech.getAvailableVoicesAsync()
    const match = pickVoice(voices, locale)
    // An empty list may only mean the engine was still starting, so ask again next time
    if (voices.length) cache.set(locale, match)
    return match
  } catch {
    return { voice: undefined, missing: false }
  }
}

/** Counts each request, so a reply for an older one is ignored */
let current = 0

export function stopSpeaking() {
  current++
  void Speech.stop()
}

/**
 * Reads `text` aloud, replacing anything being read. `onEnd` runs once when it finishes,
 * is stopped or fails; `onMissingVoice` runs when the phone has no voice for the language.
 * If the chosen voice fails (its data was never downloaded), it tries the system default.
 */
export async function speak(
  text: string,
  locale: string,
  { onEnd, onMissingVoice }: { onEnd: () => void; onMissingVoice: () => void },
) {
  const request = ++current
  void Speech.stop()
  const { voice, missing } = await findVoice(locale)
  // Stopped, or another step started, while the voice was being looked up
  if (request !== current) return
  if (missing) {
    onEnd()
    onMissingVoice()
    return
  }
  let ended = false
  const end = () => {
    if (ended || request !== current) return
    ended = true
    onEnd()
  }
  const attempt = (withVoice: boolean) =>
    Speech.speak(text, {
      language: locale,
      voice: withVoice ? voice : undefined,
      rate: 0.95,
      onDone: end,
      onStopped: end,
      onError: () => {
        if (request !== current) return
        if (withVoice && voice) attempt(false)
        else {
          end()
          onMissingVoice()
        }
      },
    })
  attempt(true)
}
