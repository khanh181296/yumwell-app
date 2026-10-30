import * as Haptics from 'expo-haptics'
import type { LucideIcon } from 'lucide-react-native'
import { CalendarDays, ChefHat, Compass, Heart, Settings } from 'lucide-react-native'
import { useEffect } from 'react'
import { Platform, Pressable, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon, Text } from '@/components/ui'
import { playEffect } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'

import type { TabBarProps } from './fun-tab-bar'

const ICONS: Record<string, LucideIcon> = {
  index: ChefHat,
  plan: CalendarDays,
  explore: Compass,
  saved: Heart,
  settings: Settings,
}

/** A wisp of steam that rises off the plate and fades, again and again */
function Steam({ delay, left }: { delay: number; left: number }) {
  const rise = useSharedValue(0)
  useEffect(() => {
    rise.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false),
    )
  }, [rise, delay])
  const style = useAnimatedStyle(() => ({
    opacity: 0.7 * (1 - rise.value),
    transform: [{ translateY: -rise.value * 12 }, { scaleY: 0.6 + rise.value * 0.6 }],
  }))
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: -6,
          left,
          width: 3,
          height: 9,
          borderRadius: 2,
          backgroundColor: 'rgba(255,255,255,0.9)',
        },
        style,
      ]}
    />
  )
}

/** The chosen tab sits on a little enamel plate with steam rising off it */
function Plate({ focused, icon }: { focused: boolean; icon: LucideIcon }) {
  const { colors } = useThemeColors()
  const scale = useSharedValue(focused ? 1 : 0.7)
  useEffect(() => {
    scale.value = withSpring(focused ? 1 : 0.7, { damping: 10, stiffness: 200 })
  }, [focused, scale])
  const plate = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  return (
    <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      {focused && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.enamel,
              borderWidth: 3,
              borderColor: colors.butter,
            },
            plate,
          ]}
        >
          <Steam delay={0} left={16} />
          <Steam delay={450} left={23} />
          <Steam delay={900} left={30} />
        </Animated.View>
      )}
      {/* Above the plate: a positioned sibling would otherwise paint over it on web */}
      <View style={{ zIndex: 1 }}>
        <Icon
          as={icon}
          size={focused ? 24 : 22}
          color={focused ? 'tomato' : 'butter'}
          strokeWidth={focused ? 2.5 : 2}
        />
      </View>
    </View>
  )
}

/** A wooden chopping-board tab bar */
export function KitchenTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets()
  const { colors } = useThemeColors()
  return (
    <View
      style={{
        backgroundColor: colors.wood,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 8),
      }}
    >
      <View className="flex-row">
        {state.routes.map((route, index) => {
          const focused = state.index === index
          const { options } = descriptors[route.key]!
          const label = typeof options.title === 'string' ? options.title : route.name
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (Platform.OS !== 'web') void Haptics.selectionAsync()
            if (!focused) playEffect('chop')
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
          }
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              testID={options.tabBarButtonTestID ?? `tab-${route.name}`}
              onPress={onPress}
              className="flex-1 items-center"
            >
              <Plate focused={focused} icon={ICONS[route.name] ?? ChefHat} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className={`text-[11px] ${focused ? 'font-nunito-black text-butter' : 'font-nunito-semibold text-butter/75'}`}
              >
                {label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
