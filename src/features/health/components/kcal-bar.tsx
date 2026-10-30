import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

import { cn } from '@/lib/utils'

import type { FitLevel } from '../calc'

const FILL: Record<FitLevel, string> = {
  light: 'bg-sky-400',
  fits: 'bg-emerald-500',
  hearty: 'bg-amber-500',
}

/** Rounded progress bar of kcal against a budget; fills in on mount and caps at the end */
export function KcalBar({
  value,
  budget,
  level,
  className,
}: {
  value: number
  budget: number
  level: FitLevel
  className?: string
}) {
  const ratio = Math.min(value / budget, 1)
  const width = useSharedValue(0)
  useEffect(() => {
    width.value = withTiming(ratio, { duration: 800, easing: Easing.out(Easing.cubic) })
  }, [ratio, width])
  const style = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }))
  return (
    <View className={cn('h-2.5 overflow-hidden rounded-full bg-muted', className)}>
      <Animated.View style={[{ height: '100%' }, style]}>
        <View className={cn('flex-1 rounded-full', FILL[level])} />
      </Animated.View>
    </View>
  )
}
