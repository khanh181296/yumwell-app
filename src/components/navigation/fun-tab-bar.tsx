import * as Haptics from 'expo-haptics'
import type { Tabs } from 'expo-router'
import { type ComponentProps, useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Text } from '@/components/ui'
import { playEffect } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'

export type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

const SPRING = { damping: 16, stiffness: 180 }

/**
 * Rounded floating tab bar with emoji icons: a soft pill slides to the active tab
 * and the chosen emoji hops. Labels come from each screen's `title`.
 */
export function FunTabBar({
  state,
  descriptors,
  navigation,
  emoji,
}: TabBarProps & { emoji: Record<string, string> }) {
  const insets = useSafeAreaInsets()
  const { colors } = useThemeColors()
  const [width, setWidth] = useState(0)
  const count = state.routes.length
  const tabWidth = width / count
  const x = useSharedValue(0)

  useEffect(() => {
    x.value = withSpring(state.index * tabWidth, SPRING)
  }, [state.index, tabWidth, x])

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 10), backgroundColor: colors.background }}
      className="px-3 pt-1.5"
    >
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width - 12)}
        className="flex-row rounded-full border border-border bg-card p-1.5"
        style={{
          shadowColor: '#7a3b1d',
          shadowOpacity: 0.12,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        {width > 0 && (
          // Reanimated views take no className, so the tint lives in an inner View
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 6,
                bottom: 6,
                left: 6,
                width: tabWidth,
                borderRadius: 999,
              },
              pill,
            ]}
          >
            <View className="flex-1 rounded-full bg-primary/15" />
          </Animated.View>
        )}
        {state.routes.map((route, index) => {
          const focused = state.index === index
          const options = descriptors[route.key]!.options
          const label = typeof options.title === 'string' ? options.title : route.name
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (!focused && !event.defaultPrevented) {
              void Haptics.selectionAsync()
              playEffect('tap')
              navigation.navigate(route.name, route.params)
            }
          }
          return (
            <TabButton
              key={route.key}
              emoji={emoji[route.name] ?? '•'}
              label={label}
              focused={focused}
              onPress={onPress}
              testID={options.tabBarButtonTestID}
            />
          )
        })}
      </View>
    </View>
  )
}

function TabButton({
  emoji,
  label,
  focused,
  onPress,
  testID,
}: {
  emoji: string
  label: string
  focused: boolean
  onPress: () => void
  testID?: string
}) {
  const hop = useSharedValue(0)
  const scale = useSharedValue(focused ? 1.15 : 1)

  useEffect(() => {
    scale.value = withSpring(focused ? 1.15 : 1, SPRING)
    if (focused)
      hop.value = withSequence(
        withTiming(-7, { duration: 140 }),
        withSpring(0, { damping: 6, stiffness: 220 }),
      )
  }, [focused, hop, scale])

  const icon = useAnimatedStyle(() => ({
    transform: [{ translateY: hop.value }, { scale: scale.value }],
  }))

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      className="flex-1 items-center justify-center gap-0.5 px-2 py-1.5"
    >
      <Animated.Text style={[{ fontSize: 22, opacity: focused ? 1 : 0.55 }, icon]}>
        {emoji}
      </Animated.Text>
      <Text
        variant="caption"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={1.1}
        className={
          focused
            ? 'font-nunito-bold text-[11px] text-primary'
            : 'text-[11px] text-muted-foreground'
        }
      >
        {label}
      </Text>
    </Pressable>
  )
}
