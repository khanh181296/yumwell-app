import { Redirect, Tabs } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { KitchenTabBar } from '@/components/navigation/kitchen-tab-bar'
import { useKitchenStore } from '@/features/kitchen'

export default function AppLayout() {
  const { t } = useTranslation()
  const onboarded = useKitchenStore((state) => state.onboarded)

  if (!onboarded) return <Redirect href="/welcome" />

  return (
    <Tabs tabBar={(props) => <KitchenTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.today'), tabBarButtonTestID: 'tab-today' }}
      />
      <Tabs.Screen
        name="plan"
        options={{ title: t('tabs.plan'), tabBarButtonTestID: 'tab-plan' }}
      />
      <Tabs.Screen
        name="explore"
        options={{ title: t('tabs.explore'), tabBarButtonTestID: 'tab-explore' }}
      />
      <Tabs.Screen
        name="saved"
        options={{ title: t('tabs.saved'), tabBarButtonTestID: 'tab-saved' }}
      />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  )
}
