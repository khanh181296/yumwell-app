import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'

/** Pulsing placeholder. Size it with className, e.g. `h-4 w-32`. */
export function Skeleton({ className }: { className?: string }) {
  const { colors } = useThemeColors()
  const opacity = useSharedValue(1)

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.4, { duration: 800 }), -1, true)
  }, [opacity])

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }))

  // Size and shape go on a plain View; NativeWind does not style reanimated views on web
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn('overflow-hidden rounded', className)}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.muted }, style]} />
    </View>
  )
}
