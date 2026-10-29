import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import {
  ArrowLeft,
  Heart,
  Pencil,
  Share2,
  ShoppingBasket,
  ThumbsDown,
  Timer,
  Trash2,
} from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { dialog, toast } from '@/components/feedback'
import { Float } from '@/components/motion'
import { Button, Checkbox, EmptyState, Icon, Text } from '@/components/ui'
import { CalorieCard } from '@/features/health'
import { useKitchenStore } from '@/features/kitchen'
import {
  CUISINE_STYLE,
  EmojiTile,
  getRecipe,
  hasDishImage,
  RecipeMeta,
  SafetyCard,
  scaleAmount,
  ServingsStepper,
  ShareCard,
  shareRecipe,
  useCustomRecipes,
  useRecipeText,
} from '@/features/recipes'
import { AdBanner } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { playEffect } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const recipe = getRecipe(id)
  const { t } = useTranslation()
  const { text, duration, ingredientName, amount, language } = useRecipeText()
  const insets = useSafeAreaInsets()
  const { scheme } = useThemeColors()
  const isFavorite = useKitchenStore((state) => state.favorites.includes(id))
  const isDisliked = useKitchenStore((state) => state.disliked.includes(id))
  const [servings, setServings] = useState(recipe?.servings ?? 2)
  const [have, setHave] = useState<Set<string>>(new Set())
  const shareCardRef = useRef<View>(null)
  // Re-render after editing a dish of my own
  useCustomRecipes((state) => state.recipes)

  useEffect(() => {
    if (recipe) analytics.track({ name: 'recipe_view', recipe: recipe.id })
  }, [recipe])

  if (!recipe) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <EmptyState title="🍽️" description={t('recipe.notFound')} />
      </SafeAreaView>
    )
  }

  const toggleDisliked = () => {
    void Haptics.selectionAsync()
    const hidden = useKitchenStore.getState().toggleDisliked(recipe.id)
    toast.info(t(hidden ? 'recipe.dislikeAdded' : 'recipe.dislikeRemoved'))
  }

  const toggleFavorite = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const added = useKitchenStore.getState().toggleFavorite(recipe.id)
    if (added) playEffect('add')
    toast.success(t(added ? 'recipe.favoriteAdded' : 'recipe.favoriteRemoved'))
  }

  const toggleHave = (key: string) =>
    setHave((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const missing = recipe.ingredients.filter((item, index) => !have.has(`${item.id}-${index}`))

  const addMissing = () => {
    const count = useKitchenStore.getState().addToShopping(
      missing.map((item) => ({
        ingredientId: item.id,
        unit: item.unit,
        amount: scaleAmount(item.amount, recipe.servings, servings),
      })),
    )
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    playEffect('add')
    toast.success(t('recipe.addedToShopping', { count }))
  }

  const share = () => {
    analytics.track({ name: 'recipe_shared', recipe: recipe.id })
    void shareRecipe(shareCardRef, t('recipe.shareMessage', { name: text(recipe.name) })).then(
      (result) => {
        if (result === 'copied') toast.success(t('share.copied'))
        else if (result === 'failed') toast.error(t('share.failed'))
      },
    )
  }

  const removeCustom = async () => {
    const confirmed = await dialog.confirm({
      title: t('recipe.deleteConfirm'),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (!confirmed) return
    useCustomRecipes.getState().remove(recipe.id)
    router.back()
  }

  const stepsTranslated = language === 'en' || recipe.steps.every((step) => step.text[language])

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}>
        <View
          className="items-center rounded-b-2xl pb-8"
          style={{
            paddingTop: insets.top + 8,
            backgroundColor: CUISINE_STYLE[recipe.cuisine].tile[scheme],
          }}
        >
          <View className="w-full flex-row justify-between px-4">
            <RoundButton label={t('common.back')} onPress={() => router.back()}>
              <Icon as={ArrowLeft} size={22} color="foreground" />
            </RoundButton>
            <View className="flex-row gap-2">
              {recipe.custom && (
                <RoundButton
                  label={t('recipe.edit')}
                  onPress={() => router.push(`/recipe/new?id=${recipe.id}`)}
                >
                  <Icon as={Pencil} size={20} color="foreground" />
                </RoundButton>
              )}
              <RoundButton
                label={t(isDisliked ? 'recipe.dislikeRemoved' : 'recipe.dislike')}
                onPress={toggleDisliked}
                testID="dislike-button"
              >
                <Icon as={ThumbsDown} size={20} color={isDisliked ? 'destructive' : 'foreground'} />
              </RoundButton>
              <RoundButton label={t('recipe.share')} onPress={share} testID="share-button">
                <Icon as={Share2} size={20} color="foreground" />
              </RoundButton>
              <RoundButton
                label={t('recipe.favoriteAdded')}
                onPress={toggleFavorite}
                testID="favorite-button"
              >
                <Icon as={Heart} size={22} color={isFavorite ? 'destructive' : 'foreground'} />
              </RoundButton>
            </View>
          </View>
          <Float>
            <EmojiTile
              emoji={recipe.emoji}
              cuisine={recipe.cuisine}
              recipeId={recipe.id}
              size={hasDishImage(recipe.id) ? 220 : 140}
              className="mt-2 bg-transparent"
            />
          </Float>
        </View>

        <View className="gap-3 px-5 pt-5">
          <Text variant="caption" tone="primary">
            {CUISINE_STYLE[recipe.cuisine].flag} {t(`cuisines.${recipe.cuisine}`)} ·{' '}
            {recipe.meals.map((meal) => t(`meals.${meal}`)).join(' · ')}
          </Text>
          <Text variant="h1">{text(recipe.name)}</Text>
          <Text tone="muted">{text(recipe.description)}</Text>
          <RecipeMeta recipe={recipe} />
          <CalorieCard recipe={recipe} />
          {recipe.marinateMinutes ? (
            <Text variant="caption" tone="muted">
              ⏳ {t('recipe.marinate', { time: duration(recipe.marinateMinutes) })}
            </Text>
          ) : null}
        </View>

        {recipe.customIngredients?.length ? (
          <View className="mt-6 gap-3 px-5">
            <Text variant="h2">{t('recipe.ingredients')}</Text>
            <View className="rounded-xl border border-border bg-card px-4 py-2">
              {recipe.customIngredients.map((line, index) => (
                <Text key={index} className="py-1.5">
                  • {line}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        <View className={`mt-6 gap-3 px-5 ${recipe.ingredients.length ? '' : 'hidden'}`}>
          <View className="flex-row items-center justify-between">
            <Text variant="h2">{t('recipe.ingredients')}</Text>
            <ServingsStepper value={servings} onChange={setServings} />
          </View>
          <View className="rounded-xl border border-border bg-card">
            {recipe.ingredients.map((item, index) => {
              const key = `${item.id}-${index}`
              const checked = have.has(key)
              return (
                <Pressable
                  key={key}
                  onPress={() => toggleHave(key)}
                  className={`flex-row items-center gap-3 px-4 py-3 ${index ? 'border-t border-border' : ''}`}
                >
                  <Checkbox checked={checked} onChange={() => toggleHave(key)} />
                  <Text className={`flex-1 ${checked ? 'text-muted-foreground line-through' : ''}`}>
                    {ingredientName(item.id)}
                  </Text>
                  <Text variant="label" tone="muted">
                    {amount(item, recipe.servings, servings)}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          {missing.length > 0 && (
            <Button
              variant="secondary"
              icon={ShoppingBasket}
              label={t('recipe.addMissing')}
              onPress={addMissing}
            />
          )}
        </View>

        <View className="mt-6 gap-3 px-5">
          <Text variant="h2">{t('recipe.steps')}</Text>
          {!stepsTranslated && (
            <Text variant="caption" tone="muted">
              {t('recipe.translationNote')}
            </Text>
          )}
          {recipe.steps.map((step, index) => (
            <View key={index} className="flex-row gap-3">
              <View className="size-8 items-center justify-center rounded-full bg-primary">
                <Text variant="label" className="text-primary-foreground">
                  {index + 1}
                </Text>
              </View>
              <View className="flex-1 gap-1 pt-1">
                <Text>{text(step.text)}</Text>
                {step.timerSeconds ? (
                  <View className="flex-row items-center gap-1 self-start rounded-full bg-muted px-3 py-1">
                    <Icon as={Timer} size={14} color="primary" />
                    <Text variant="caption" tone="primary">
                      {duration(Math.round(step.timerSeconds / 60))}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </View>
        <View className="mt-6 px-5">
          <SafetyCard recipe={recipe} />
        </View>
        {recipe.custom && (
          <View className="mt-6 px-5">
            <Button
              variant="ghost"
              icon={Trash2}
              label={t('recipe.delete')}
              onPress={removeCustom}
            />
          </View>
        )}
        <View className="mt-6">
          <AdBanner />
        </View>
        {/* Off-screen card used for the shared image */}
        <View pointerEvents="none" style={{ position: 'absolute', left: -2000, top: 0 }}>
          <View ref={shareCardRef} collapsable={false}>
            <ShareCard recipe={recipe} />
          </View>
        </View>
      </ScrollView>

      <View
        className={`absolute inset-x-0 bottom-0 border-t border-border bg-background px-5 pt-3 ${recipe.steps.length ? '' : 'hidden'}`}
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Button
          size="lg"
          label={`👩‍🍳 ${t('recipe.startCooking')}`}
          onPress={() => router.push(`/recipe/${recipe.id}/cook`)}
          testID="start-cooking"
        />
      </View>
    </View>
  )
}

function RoundButton({
  label,
  onPress,
  children,
  testID,
}: {
  label: string
  onPress: () => void
  children: React.ReactNode
  testID?: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      className="size-11 items-center justify-center rounded-full bg-card/90 active:scale-90"
    >
      {children}
    </Pressable>
  )
}
