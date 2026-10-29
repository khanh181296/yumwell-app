import * as Sharing from 'expo-sharing'
import type { View } from 'react-native'
import { captureRef } from 'react-native-view-shot'

import { shareText } from '@/lib/share'

/** Share the card as an image when possible, otherwise as text */
export async function shareRecipe(card: React.RefObject<View | null>, message: string) {
  try {
    if (card.current && (await Sharing.isAvailableAsync())) {
      const uri = await captureRef(card, { format: 'png', quality: 1 })
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: message })
      return 'shared' as const
    }
  } catch {
    // Fall back to text below
  }
  return shareText(message)
}
