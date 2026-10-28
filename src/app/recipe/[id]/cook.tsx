import { useKeepAwake } from 'expo-keep-awake'
import { router, useLocalSearchParams } from 'expo-router'
import * as Speech from 'expo-speech'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Pressable, ScrollView, View } from 'react-native'
import Animated, { FadeIn, SlideInRight, ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { toast } from '@/components/feedback'
import { Button, Icon, Text } from '@/components/ui'
import { formatClock, useCountdown } from '@/features/cook'
import { computeBadges, currentStreak, useKitchenStore } from '@/features/kitchen'
import { EmojiText, getRecipe, useRecipeText } from '@/features/recipes'
import { maybeShowInterstitial, prepareInterstitial } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { maybeAskForReview } from '@/lib/review'
import { playEffect } from '@/lib/sound'
import { bestVoice } from '@/lib/speech'
import { entering } from '@/lib/utils'

const SPEECH_LOCALE = {
  en: 'en-US',
  vi: 'vi-VN',
  es: 'es-ES',
  ko: 'ko-KR',
  ja: 'ja-JP',
  zh: 'zh-CN',
} as const

function badgesNow() {
  const { history, cookDays } = useKitchenStore.getState()
  return computeBadges(history, cookDays, currentStreak(cookDays))
}

export default function CookScreen() {
  useKeepAwake()
  const { id } = useLocalSearchParams<{ id: string }>()
  const recipe = getRecipe(id)
  const { t } = useTranslation()
  const { text } = useRecipeText()
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  // Native SafeAreaView reports no inset inside an iOS full-screen modal, so pad manually
  const insets = useSafeAreaInsets()
  const safe = { paddingTop: insets.top, paddingBottom: insets.bottom }
  const { language } = useRecipeText()

  // Stop reading when the step changes or the screen closes (onStopped resets the state)
  useEffect(() => {
    void Speech.stop()
  }, [index])
  useEffect(() => () => void Speech.stop(), [])
  // Load the after-cooking ad now, so it is ready (or skipped) when the dish is done
  useEffect(() => void prepareInterstitial(), [])

  if (!recipe) return null
  const steps = recipe.steps
  const step = steps[index]!
  const last = index === steps.length - 1

  // A native alert: the in-app dialog host cannot present above this full-screen modal on iOS
  const exit = () => {
    if (done) return router.back()
    Alert.alert(t('cook.exit'), t('cook.exitMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.close'), style: 'destructive', onPress: () => router.back() },
    ])
  }

  const readAloud = () => {
    if (speaking) {
      void Speech.stop()
      setSpeaking(false)
      return
    }
    // Speak in the language the step is actually written in
    const spoken = step.text[language] ? language : 'en'
    setSpeaking(true)
    const locale = SPEECH_LOCALE[spoken]
    void bestVoice(locale).then((voice) =>
      Speech.speak(text(step.text), {
        language: locale,
        voice,
        rate: 0.95,
        onDone: () => setSpeaking(false),
        onStopped: () => setSpeaking(false),
      }),
    )
  }

  const finish = () => {
    const before = badgesNow()
    useKitchenStore.getState().markCooked(recipe.id)
    const fresh = badgesNow().filter(
      (badge) => badge.earned && !before.find((item) => item.id === badge.id)?.earned,
    )
    for (const badge of fresh) {
      toast.success(
        t('saved.badgeEarned', { name: t(`saved.badges.${badge.id}`), emoji: badge.emoji }),
      )
    }
    playEffect(fresh.length ? 'badge' : 'win')
    analytics.track({ name: 'cook_finished', recipe: recipe.id })
    void maybeAskForReview(useKitchenStore.getState().history.length)
    setDone(true)
  }

  if (done) {
    return (
      <View style={safe} className="flex-1 items-center justify-center gap-4 bg-background px-8">
        <Animated.View entering={entering(ZoomIn.springify())}>
          <EmojiText emoji={recipe.emoji} size={96} />
        </Animated.View>
        <Text variant="h1" className="text-center">
          {t('cook.doneTitle')}
        </Text>
        <Text tone="muted" className="text-center">
          {t('cook.doneMessage', { name: text(recipe.name) })}
        </Text>
        <Button
          size="lg"
          className="mt-4 w-full"
          label={t('common.done')}
          onPress={() => {
            router.back()
            maybeShowInterstitial()
          }}
        />
      </View>
    )
  }

  return (
    <View style={safe} className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-4 pt-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={exit}
          className="size-11 items-center justify-center rounded-full bg-muted active:scale-90"
        >
          <Icon as={X} size={22} color="foreground" />
        </Pressable>
        <View className="flex-1 gap-1">
          <Text variant="label" tone="muted">
            {t('cook.step', { current: index + 1, total: steps.length })}
          </Text>
          <View className="h-2 overflow-hidden rounded-full bg-muted">
            <View
              className="h-full rounded-full bg-primary"
              style={{ width: `${((index + 1) / steps.length) * 100}%` }}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={speaking ? t('cook.stopReading') : t('cook.readAloud')}
          onPress={readAloud}
          className="size-11 items-center justify-center rounded-full bg-secondary active:scale-90"
          testID="read-aloud"
        >
          <Icon as={speaking ? VolumeX : Volume2} size={22} color="secondary-foreground" />
        </Pressable>
      </View>

      <ScrollView contentContainerClassName="grow justify-center gap-8 px-6 py-8">
        <Animated.View
          key={index}
          entering={entering(SlideInRight.duration(250))}
          className="gap-6"
        >
          <View className="size-16 items-center justify-center self-center rounded-full bg-primary">
            <Text variant="h1" className="text-primary-foreground">
              {index + 1}
            </Text>
          </View>
          <Text className="text-center font-nunito-semibold text-2xl leading-10">
            {text(step.text)}
          </Text>
        </Animated.View>
        {step.timerSeconds ? (
          <StepTimer key={`timer-${index}`} seconds={step.timerSeconds} />
        ) : null}
      </ScrollView>

      <View className="flex-row gap-3 px-5 pb-4">
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          icon={ChevronLeft}
          label={t('cook.previous')}
          disabled={index === 0}
          onPress={() => setIndex(index - 1)}
        />
        <Button
          size="lg"
          className="flex-1"
          icon={last ? undefined : ChevronRight}
          label={last ? `🎉 ${t('cook.finish')}` : t('cook.next')}
          onPress={() => (last ? finish() : setIndex(index + 1))}
          testID="cook-next"
        />
      </View>
    </View>
  )
}

function StepTimer({ seconds }: { seconds: number }) {
  const { t } = useTranslation()
  const { remaining, running, start, pause, reset } = useCountdown(seconds, () => {
    playEffect('timer')
    toast.success(`⏰ ${t('cook.timerDone')}`)
  })

  return (
    <Animated.View
      entering={entering(FadeIn)}
      className="items-center gap-4 self-center rounded-2xl bg-secondary px-8 py-6"
    >
      <Text
        className="font-nunito-black text-6xl text-secondary-foreground"
        accessibilityLiveRegion="polite"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {formatClock(remaining)}
      </Text>
      <View className="flex-row gap-3">
        <Button
          icon={running ? Pause : Play}
          label={running ? t('cook.pauseTimer') : t('cook.startTimer')}
          onPress={running ? pause : start}
        />
        <Button variant="outline" icon={RotateCcw} label={t('cook.resetTimer')} onPress={reset} />
      </View>
    </Animated.View>
  )
}
