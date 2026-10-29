import '@/global.css'
import '@/lib/theme/interop'
import '@/lib/i18n'

import {
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito'
import { type Href, router, Stack, useNavigationContainerRef, usePathname } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorFallback } from '@/components/error-fallback'
import { useKitchenStore } from '@/features/kitchen'
import { usePremium } from '@/features/premium'
import { upcomingReminders } from '@/features/reminders'
import { initAds, setAdsEnabled } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { setupQueryManagers } from '@/lib/api'
import { initFirebase, startPushNotifications } from '@/lib/firebase'
import { initMonitoring, navigationIntegration, wrapRoot } from '@/lib/monitoring'
import { useOtaUpdates } from '@/lib/ota'
import { onReminderOpened, scheduleMealReminders } from '@/lib/reminders'
import { initSound } from '@/lib/sound'
import { loadColorSchemePreference } from '@/lib/theme'
import { AppProviders } from '@/providers/app-providers'

export const ErrorBoundary = ErrorFallback

export const unstable_settings = { initialRouteName: '(app)' }

initMonitoring()
initFirebase()
void SplashScreen.preventAutoHideAsync()
loadColorSchemePreference()
setupQueryManagers()

function RootLayout() {
  const navigationRef = useNavigationContainerRef()
  const pathname = usePathname()
  const { i18n } = useTranslation()
  const remindersEnabled = useKitchenStore((state) => state.remindersEnabled)
  const plus = usePremium((state) => state.plus)
  const [fontsLoaded, fontError] = useFonts({
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  })
  useOtaUpdates()

  useEffect(() => {
    navigationIntegration.registerNavigationContainer(navigationRef)
  }, [navigationRef])

  useEffect(() => {
    analytics.screen(pathname)
  }, [pathname])

  useEffect(() => {
    if (!fontsLoaded && !fontError) return
    void SplashScreen.hideAsync()
    // Consent form (where required) and the iOS tracking prompt, once the UI is visible
    void initAds()
    void initSound()
  }, [fontsLoaded, fontError])

  useEffect(() => {
    setAdsEnabled(!plus)
  }, [plus])

  // Roll the dish suggestions forward on every start; text follows the app language
  useEffect(() => {
    if (remindersEnabled) void scheduleMealReminders(upcomingReminders())
  }, [remindersEnabled, i18n.language])

  // A tapped reminder opens the suggested recipe
  useEffect(() => onReminderOpened((url) => router.push(url as Href)), [])
  useEffect(
    () => startPushNotifications(i18n.language, (url) => router.push(url as Href)),
    [i18n.language],
  )

  if (!fontsLoaded && !fontError) return null

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="recipe/[id]/index" />
        <Stack.Screen
          name="recipe/[id]/cook"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
        />
        <Stack.Screen name="fridge" />
        <Stack.Screen name="shopping" />
        <Stack.Screen name="occasion/[id]" />
        <Stack.Screen name="recipe/new" />
        <Stack.Screen name="diet" />
        <Stack.Screen name="household" />
        <Stack.Screen name="body" />
        <Stack.Screen name="about" />
        <Stack.Screen name="licenses" />
        <Stack.Screen name="feedback" />
        <Stack.Screen name="legal/[doc]" />
        <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
      </Stack>
    </AppProviders>
  )
}

export default wrapRoot(RootLayout)
