import type { View } from 'react-native'

import { shareText } from '@/lib/share'

export async function shareRecipe(_card: React.RefObject<View | null>, message: string) {
  return shareText(message)
}
