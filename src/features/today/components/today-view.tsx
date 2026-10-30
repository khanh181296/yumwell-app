import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import {
  Heart,
  Refrigerator,
  ShoppingBasket,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react-native'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated'

import { toast } from '@/components/feedback'
import { Confetti, EmojiPop, Pulse } from '@/components/motion'
import { Button, Icon, Text } from '@/components/ui'
import { CalorieFit, useDailyTarget } from '@/features/health'
import { activeExclusions, SPINS_PER_AD, spinsLeft, useKitchenStore } from '@/features/kitchen'
import { activeOccasions } from '@/features/occasions'
import { usePremium } from '@/features/premium'
import {
  Chip,
  type Cuisine,
  CUISINE_STYLE,
  CUISINES,
  type DishType,
  EmojiTile,
  filterRecipes,
  type Meal,
  mealForHour,
  MEALS,
  type Recipe,
  RecipeMeta,
  useCustomRecipes,
  useRecipeText,
} from '@/features/recipes'
import { AdBanner, showRewardedAd } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { isProduction } from '@/lib/env'
import { playEffect, stopEffect, useScreenMusic, useSoundPrefs } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'
import { entering } from '@/lib/utils'
import { fetchWeather, weatherEmoji, type WeatherMood } from '@/lib/weather'

import { sampleForWheel, seededRandom } from '../sample'
import { SpinWheel, type SpinWheelRef, type WheelSlice } from './spin-wheel'

const MEAL_EMOJI: Record<Meal, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙' }
const RECENT_DAYS = 3

const WEATHER_TYPES: Record<WeatherMood, DishType[]> = {
  cold: ['soup', 'noodles'],
  hot: ['salad', 'snack'],
  mild: [],
}

const WHEEL_COLORS = {
  light: ['#FFD6C2', '#FFF0B8', '#CDEFD9', '#D3E4FF', '#FFD5E5', '#E6DBFF', '#C9F0EE', '#FFE3C2'],
  dark: ['#6B3B28', '#5E5225', '#2E5641', '#2F4268', '#643248', '#493A6A', '#285A57', '#64462A'],
}

function greetingKey(hour: number) {
  if (hour < 12) return 'morning' as const
  if (hour < 18) return 'afternoon' as const
  return 'evening' as const
}

export function TodayView() {
  const { t } = useTranslation()
  const { scheme } = useThemeColors()
  const { width } = useWindowDimensions()
  const wheelRef = useRef<SpinWheelRef>(null)
  const scrollRef = useRef<ScrollView>(null)
  const scrolledTo = useRef<Recipe | null>(null)

  const [now] = useState(() => new Date())
  const [meal, setMealState] = useState<Meal>(() => mealForHour(now.getHours(), now.getMinutes()))
  const cuisines = useKitchenStore((state) => state.cuisines)
  const vegetarian = useKitchenStore((state) => state.vegetarian)
  const quick = useKitchenStore((state) => state.quick)
  const lazy = useKitchenStore((state) => state.lazy)
  const exclude = useKitchenStore((state) => state.exclude)
  const noSpicy = useKitchenStore((state) => state.noSpicy)
  const members = useKitchenStore((state) => state.members)
  const eatingToday = useKitchenStore((state) => state.eatingToday)
  const disliked = useKitchenStore((state) => state.disliked)
  const favorites = useKitchenStore((state) => state.favorites)
  const weatherEnabled = useKitchenStore((state) => state.weatherEnabled)
  const customRecipes = useCustomRecipes((state) => state.recipes)
  const plus = usePremium((state) => state.plus)
  // Test builds spin without a daily limit
  const unlimited = plus || !isProduction
  const musicOn = useSoundPrefs((state) => state.music)
  useScreenMusic(cuisines.at(-1) ?? 'world')
  const { data: weather } = useQuery({
    queryKey: ['weather'],
    queryFn: fetchWeather,
    enabled: weatherEnabled,
    staleTime: 60 * 60_000,
  })
  const occasions = useMemo(() => activeOccasions(now), [now])
  const history = useKitchenStore((state) => state.history)
  const spins = useKitchenStore((state) => state.spins)
  const { consumeSpin, addBonusSpins } = useKitchenStore.getState()

  const exclusions = useMemo(
    () => activeExclusions({ exclude, noSpicy, members, eatingToday, disliked }),
    [exclude, noSpicy, members, eatingToday, disliked],
  )
  const candidates = useMemo(
    () =>
      filterRecipes({
        meal,
        cuisines,
        vegetarian,
        lazy,
        maxMinutes: quick ? 30 : undefined,
        ...exclusions,
      }),
    // customRecipes: re-filter when the user adds a dish
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meal, cuisines, vegetarian, quick, lazy, exclusions, customRecipes],
  )
  const prefer = weather ? WEATHER_TYPES[weather.mood] : []
  const recent = useMemo(() => {
    const since = now.getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000
    return history.filter((entry) => entry.at >= since).map((entry) => entry.recipeId)
  }, [history, now])

  // Favorites and dishes cooked before teach the wheel what the user enjoys
  const liked = useMemo(
    () => [...new Set([...favorites, ...history.map((entry) => entry.recipeId)])],
    [favorites, history],
  )
  const [seed, setSeed] = useState(1)
  const wheel = useMemo(
    () => sampleForWheel(candidates, recent, 8, seededRandom(seed), prefer, liked),
    // prefer only changes with the weather
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [candidates, recent, seed, weather?.mood, liked],
  )
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<Recipe | null>(null)

  // Changing a filter shows a fresh wheel without the previous result
  const setMeal = (value: Meal) => {
    setMealState(value)
    setResult(null)
  }
  const setCuisines = (value: Cuisine[]) => {
    useKitchenStore.getState().setCuisines(value)
    setResult(null)
  }
  const setVegetarian = (value: boolean) => {
    useKitchenStore.getState().setVegetarian(value)
    setResult(null)
  }
  const setQuick = (value: boolean) => {
    useKitchenStore.getState().setQuick(value)
    setResult(null)
  }
  const setLazy = (value: boolean) => {
    useKitchenStore.getState().setLazy(value)
    setResult(null)
  }
  const toggleEater = (id: string) => {
    useKitchenStore.getState().toggleEatingToday(id)
    setResult(null)
  }

  const palette = WHEEL_COLORS[scheme]
  const slices: WheelSlice[] = wheel.map((recipe, index) => ({
    key: recipe.id,
    emoji: recipe.emoji,
    color: palette[index % palette.length]!,
  }))

  const left = unlimited ? Infinity : spinsLeft(spins)

  const spin = () => {
    if (spinning || !candidates.length) return
    if (!unlimited && !consumeSpin()) return
    const nextSeed = Math.floor(Math.random() * 2 ** 31)
    const next = sampleForWheel(candidates, recent, 8, seededRandom(nextSeed), prefer, liked)
    const index = Math.floor(Math.random() * next.length)
    setResult(null)
    setSpinning(true)
    setSeed(nextSeed)
    // Let the new wheel render before it starts turning
    setTimeout(() => wheelRef.current?.spinTo(index), 60)
    playEffect('spin')
    analytics.track({ name: 'wheel_spin', meal })
  }

  const onSpinEnd = (index: number) => {
    setSpinning(false)
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    stopEffect('spin')
    playEffect('sizzle')
    setResult(wheel[index] ?? null)
  }

  const watchAd = async () => {
    analytics.track({ name: 'out_of_spins' })
    const earned = await showRewardedAd()
    if (earned) {
      addBonusSpins(SPINS_PER_AD)
      analytics.track({ name: 'rewarded_spins' })
    } else {
      toast.info(t('today.adUnavailable'))
    }
  }

  const toggleCuisine = (cuisine: Cuisine) =>
    setCuisines(
      cuisines.includes(cuisine)
        ? cuisines.filter((item) => item !== cuisine)
        : [...cuisines, cuisine],
    )

  const wheelSize = Math.min(width - 64, 320)
  const cuisineKey = cuisines.join(',') || 'all'

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerClassName="gap-5 pb-8 pt-2"
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-start gap-3 px-5">
        <View className="flex-1 gap-1">
          <Text tone="muted">{t(`today.greeting.${greetingKey(now.getHours())}`)} 👋</Text>
          <Text variant="h1">{t(`today.question.${meal}`)}</Text>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: musicOn }}
          accessibilityLabel={t('settings.music')}
          hitSlop={8}
          onPress={() => useSoundPrefs.getState().setMusic(!musicOn)}
          className="mt-1 size-11 items-center justify-center rounded-full bg-secondary active:scale-90"
          testID="music-toggle"
        >
          <Icon
            as={musicOn ? Volume2 : VolumeX}
            size={20}
            color={musicOn ? 'primary' : 'muted-foreground'}
          />
        </Pressable>
      </View>

      <View className="flex-row gap-2 px-5">
        {MEALS.map((item) => (
          <Chip
            key={item}
            className="flex-1 justify-center px-2"
            emoji={MEAL_EMOJI[item]}
            label={t(`meals.${item}`)}
            selected={meal === item}
            onPress={() => setMeal(item)}
          />
        ))}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 px-5"
      >
        <Chip
          label={t('cuisines.all')}
          emoji="🌏"
          selected={!cuisines.length}
          onPress={() => setCuisines([])}
        />
        {CUISINES.map((cuisine) => (
          <Chip
            key={cuisine}
            label={t(`cuisines.${cuisine}`)}
            emoji={CUISINE_STYLE[cuisine].flag}
            selected={cuisines.includes(cuisine)}
            onPress={() => toggleCuisine(cuisine)}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 px-5"
      >
        <Chip label={t('today.lazy')} emoji="😴" selected={lazy} onPress={() => setLazy(!lazy)} />
        <Chip
          label={t('today.vegetarian')}
          emoji="🥬"
          selected={vegetarian}
          onPress={() => setVegetarian(!vegetarian)}
        />
        <Chip
          label={t('today.quick')}
          emoji="⚡"
          selected={quick}
          onPress={() => setQuick(!quick)}
        />
      </ScrollView>

      {members.length > 0 && (
        <View className="gap-2">
          <Text variant="label" tone="muted" className="px-5">
            {t('today.whoIsEating')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 px-5"
          >
            <Chip label={t('today.me')} emoji="🙋" selected />
            {members.map((member) => (
              <Chip
                key={member.id}
                label={member.name}
                emoji={member.emoji}
                selected={eatingToday.includes(member.id)}
                onPress={() => toggleEater(member.id)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {weather && (
        <Text variant="caption" tone="muted" className="px-5">
          {weatherEmoji(weather)}{' '}
          {t(`today.weather.${weather.mood}`, { temp: weather.temperature })}
        </Text>
      )}

      {candidates.length ? (
        <View className="items-center gap-4 px-5">
          <View className="items-center justify-center">
            <Animated.View key={cuisineKey} entering={entering(ZoomIn.springify().damping(13))}>
              <SpinWheel ref={wheelRef} slices={slices} size={wheelSize} onSpinEnd={onSpinEnd} />
            </Animated.View>
            <EmojiPop
              popKey={cuisineKey}
              emoji={cuisines.length ? CUISINE_STYLE[cuisines.at(-1)!].flag : '🌏'}
            />
            {result && <Confetti burstKey={result.id + seed} />}
          </View>

          {left > 0 ? (
            <Pulse active={!spinning && !result}>
              <Button
                size="lg"
                className="w-full"
                icon={Sparkles}
                label={result ? t('today.spinAgain') : t('today.spin')}
                loading={spinning}
                onPress={spin}
                testID="spin-button"
              />
            </Pulse>
          ) : (
            <Button
              size="lg"
              variant="secondary"
              className="w-full"
              label={`🎬 ${t('today.watchAd', { count: SPINS_PER_AD })}`}
              onPress={watchAd}
            />
          )}
          <Text variant="caption" tone="muted">
            {unlimited
              ? t('premium.unlimited')
              : left > 0
                ? t('today.spinsLeft', { count: left })
                : t('today.outOfSpins')}
          </Text>
        </View>
      ) : (
        <View className="mx-5 items-center gap-2 rounded-xl bg-muted p-6">
          <Text className="text-4xl">🤔</Text>
          <Text tone="muted" className="text-center">
            {t('today.noMatch')}
          </Text>
        </View>
      )}

      {result && (
        <View
          onLayout={(event) => {
            if (scrolledTo.current === result) return
            scrolledTo.current = result
            const y = Math.max(0, event.nativeEvent.layout.y - 24)
            setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 250)
          }}
        >
          <ResultCard recipe={result} meal={meal} onHide={() => setResult(null)} />
        </View>
      )}
      {!result && !spinning && candidates.length > 0 && (
        <Text tone="muted" className="px-8 text-center">
          {t('today.tapToSpin')}
        </Text>
      )}

      <View className="gap-3 px-5">
        {occasions.map((occasion) => (
          <Shortcut
            key={occasion.id}
            icon={Refrigerator}
            emoji={occasion.emoji}
            title={t(`occasions.${occasion.id}.title`)}
            subtitle={t(`occasions.${occasion.id}.subtitle`)}
            onPress={() => router.push(`/occasion/${occasion.id}`)}
          />
        ))}
        <BodyShortcut />
        <Shortcut
          icon={Refrigerator}
          emoji="📅"
          title={t('today.planTitle')}
          subtitle={t('today.planSubtitle')}
          onPress={() => router.push('/plan')}
        />
        <Shortcut
          icon={Refrigerator}
          emoji="🧊"
          title={t('today.fridgeTitle')}
          subtitle={t('today.fridgeSubtitle')}
          onPress={() => router.push('/fridge')}
        />
        <ShoppingShortcut />
      </View>

      <AdBanner />
    </ScrollView>
  )
}

function ResultCard({ recipe, meal, onHide }: { recipe: Recipe; meal: Meal; onHide: () => void }) {
  const { t } = useTranslation()
  const { text } = useRecipeText()
  const isFavorite = useKitchenStore((state) => state.favorites.includes(recipe.id))

  return (
    <Animated.View entering={entering(ZoomIn.springify().damping(14))}>
      <View className="mx-5">
        <View className="gap-4 rounded-2xl border-2 border-primary bg-card p-5">
          <View className="flex-row items-center gap-4">
            <EmojiTile
              emoji={recipe.emoji}
              cuisine={recipe.cuisine}
              size={84}
              recipeId={recipe.id}
            />
            <View className="flex-1 gap-1">
              <Text variant="caption" tone="primary">
                {CUISINE_STYLE[recipe.cuisine].flag} {t(`cuisines.${recipe.cuisine}`)}
              </Text>
              <Text variant="h2">{text(recipe.name)}</Text>
              <RecipeMeta recipe={recipe} />
              <CalorieFit recipe={recipe} meal={meal} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(isFavorite ? 'recipe.favoriteRemoved' : 'recipe.favoriteAdded')}
              hitSlop={10}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                useKitchenStore.getState().toggleFavorite(recipe.id)
              }}
            >
              <Icon as={Heart} size={26} color={isFavorite ? 'destructive' : 'muted-foreground'} />
            </Pressable>
          </View>
          <Text tone="muted">{text(recipe.description)}</Text>
          <Button
            label={t('today.seeRecipe')}
            onPress={() => router.push(`/recipe/${recipe.id}`)}
          />
          <Button
            variant="ghost"
            label={`👎 ${t('today.notForMe')}`}
            testID="dislike-result"
            onPress={() => {
              void Haptics.selectionAsync()
              useKitchenStore.getState().toggleDisliked(recipe.id)
              toast.info(t('recipe.dislikeAdded'))
              onHide()
            }}
          />
        </View>
      </View>
    </Animated.View>
  )
}

function BodyShortcut() {
  const { t } = useTranslation()
  const daily = useDailyTarget()
  return (
    <Shortcut
      icon={Refrigerator}
      emoji="🎯"
      title={t('body.shortcutTitle')}
      subtitle={daily ? t('body.shortcutTarget', { count: daily }) : t('body.shortcutSubtitle')}
      onPress={() => router.push('/body')}
    />
  )
}

function Shortcut({
  emoji,
  title,
  subtitle,
  onPress,
}: {
  icon: typeof Refrigerator
  emoji: string
  title: string
  subtitle: string
  onPress: () => void
}) {
  return (
    <Animated.View entering={entering(FadeInDown)}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        className="flex-row items-center gap-4 rounded-xl border border-border bg-card p-4 active:scale-[0.98]"
      >
        <View className="size-14 items-center justify-center rounded-xl bg-secondary">
          <Text className="text-3xl">{emoji}</Text>
        </View>
        <View className="flex-1">
          <Text variant="h3">{title}</Text>
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  )
}

function ShoppingShortcut() {
  const { t } = useTranslation()
  const count = useKitchenStore((state) => state.shopping.filter((item) => !item.checked).length)
  return (
    <Shortcut
      icon={ShoppingBasket}
      emoji="🧺"
      title={t('today.shoppingTitle')}
      subtitle={t('today.shoppingSubtitle', { count })}
      onPress={() => router.push('/shopping')}
    />
  )
}
