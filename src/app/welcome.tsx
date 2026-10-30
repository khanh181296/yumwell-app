import { router } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, ScrollView, View } from 'react-native'
import Animated, { FadeInRight } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { toast } from '@/components/feedback'
import { Float } from '@/components/motion'
import { Button, Card, Switch, Text } from '@/components/ui'
import { useKitchenStore } from '@/features/kitchen'
import { Chip, type Cuisine, CUISINE_STYLE, CUISINES, DIET_TAGS } from '@/features/recipes'
import { upcomingReminders } from '@/features/reminders'
import { changeLanguage, LANGUAGES, useLanguage } from '@/lib/i18n'
import { enableMealReminders } from '@/lib/reminders'
import { cn, entering } from '@/lib/utils'

const STEPS = ['language', 'cuisines', 'diet'] as const
const STEP_EMOJI = { language: '🎡', cuisines: '🌏', diet: '🥗' } as const

export default function WelcomeScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const { language } = useLanguage()
  const [step, setStep] = useState(0)
  const [reminders, setReminders] = useState(Platform.OS !== 'web')
  const cuisines = useKitchenStore((state) => state.cuisines)
  const exclude = useKitchenStore((state) => state.exclude)
  const vegetarian = useKitchenStore((state) => state.vegetarian)
  const kitchen = useKitchenStore.getState()
  const current = STEPS[step]!

  const toggleCuisine = (cuisine: Cuisine) =>
    kitchen.setCuisines(
      cuisines.includes(cuisine)
        ? cuisines.filter((item) => item !== cuisine)
        : [...cuisines, cuisine],
    )

  const finish = async () => {
    if (reminders) {
      const granted = await enableMealReminders(upcomingReminders())
      kitchen.setRemindersEnabled(granted)
      if (!granted) toast.info(t('settings.remindersDenied'))
    }
    kitchen.setOnboarded()
    router.replace('/')
  }

  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : void finish())

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row justify-center gap-2 py-2">
        {STEPS.map((item, index) => (
          <View
            key={item}
            className={cn('h-2 rounded-full', index === step ? 'w-6 bg-primary' : 'w-2 bg-muted')}
          />
        ))}
      </View>

      <ScrollView contentContainerClassName="gap-5 px-6 pb-6 pt-4">
        <Animated.View key={current} entering={entering(FadeInRight)}>
          <View className="gap-5">
            <View className="items-center gap-2">
              <Float>
                <Text className="text-7xl">{STEP_EMOJI[current]}</Text>
              </Float>
              <Text variant="h1" className="text-center">
                {t(`welcome.${current}Title`)}
              </Text>
              <Text tone="muted" className="text-center">
                {t(`welcome.${current}Hint`)}
              </Text>
            </View>

            {current === 'language' && (
              <View className="gap-2">
                {LANGUAGES.map((item) => (
                  <Chip
                    key={item.code}
                    className="justify-center"
                    label={item.label}
                    selected={item.code === language}
                    onPress={() => void changeLanguage(item.code)}
                  />
                ))}
              </View>
            )}

            {current === 'cuisines' && (
              <View className="flex-row flex-wrap justify-center gap-2">
                <Chip
                  emoji="🌏"
                  label={t('cuisines.all')}
                  selected={!cuisines.length}
                  onPress={() => kitchen.setCuisines([])}
                />
                {CUISINES.map((cuisine) => (
                  <Chip
                    key={cuisine}
                    emoji={CUISINE_STYLE[cuisine].flag}
                    label={t(`cuisines.${cuisine}`)}
                    selected={cuisines.includes(cuisine)}
                    onPress={() => toggleCuisine(cuisine)}
                  />
                ))}
              </View>
            )}

            {current === 'diet' && (
              <View className="gap-4">
                <View className="flex-row flex-wrap justify-center gap-2">
                  {DIET_TAGS.map((tag) => (
                    <Chip
                      key={tag}
                      label={t(`diet.tags.${tag}`)}
                      selected={exclude.includes(tag)}
                      onPress={() => kitchen.toggleExclude(tag)}
                    />
                  ))}
                </View>
                <Card className="gap-1">
                  <View className="flex-row items-center gap-3 px-4 py-3">
                    <Text className="flex-1">🥬 {t('today.vegetarian')}</Text>
                    <Switch
                      value={vegetarian}
                      onValueChange={kitchen.setVegetarian}
                      accessibilityLabel={t('today.vegetarian')}
                    />
                  </View>
                  {Platform.OS !== 'web' && (
                    <View className="flex-row items-center gap-3 px-4 py-3">
                      <View className="flex-1">
                        <Text>🔔 {t('settings.reminders')}</Text>
                        <Text variant="caption" tone="muted">
                          {t('welcome.remindersHint')}
                        </Text>
                      </View>
                      <Switch
                        value={reminders}
                        onValueChange={setReminders}
                        accessibilityLabel={t('settings.reminders')}
                      />
                    </View>
                  )}
                </Card>
              </View>
            )}
          </View>
        </Animated.View>
      </ScrollView>

      <View className="gap-2 px-6" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button
          size="lg"
          label={step < STEPS.length - 1 ? t('welcome.next') : t('welcome.start')}
          onPress={next}
          testID="welcome-next"
        />
        {step > 0 && (
          <Button variant="ghost" label={t('common.back')} onPress={() => setStep(step - 1)} />
        )}
      </View>
    </View>
  )
}
