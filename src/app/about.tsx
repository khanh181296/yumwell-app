import * as Application from 'expo-application'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { FileText, Lock, Scale, Server } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { SubScreen } from '@/components/layout/sub-screen'
import { Card, Divider, ListItem, Text } from '@/components/ui'
import { Env, isProduction } from '@/lib/env'

const ICON = require('../../assets/images/icon.png')

/** About the app: version, legal documents and the open-source licenses it is built with */
export default function AboutScreen() {
  const { t } = useTranslation()
  const version = Application.nativeApplicationVersion
  const build = Application.nativeBuildVersion

  return (
    <SubScreen title={t('settings.about')}>
      <View className="items-center gap-2 py-4">
        <Image
          source={ICON}
          style={{ width: 88, height: 88, borderRadius: 22 }}
          contentFit="cover"
        />
        <Text variant="h2">Yumwell</Text>
        {version ? (
          <Text tone="muted">
            {t('about.version', { version: build ? `${version} (${build})` : version })}
          </Text>
        ) : null}
      </View>
      <Card>
        <ListItem
          icon={Lock}
          title={t('settings.privacyPolicy')}
          onPress={() => router.push('/legal/privacy')}
        />
        <Divider className="ml-12" />
        <ListItem
          icon={Scale}
          title={t('settings.terms')}
          onPress={() => router.push('/legal/terms')}
        />
        <Divider className="ml-12" />
        <ListItem
          icon={FileText}
          title={t('settings.licenses')}
          onPress={() => router.push('/licenses')}
        />
        {!isProduction && (
          <>
            <Divider className="ml-12" />
            <ListItem icon={Server} title={t('settings.environment')} value={Env.APP_ENV} />
          </>
        )}
      </Card>
      <Text variant="caption" tone="muted" className="text-center">
        {t('about.madeBy')}
      </Text>
    </SubScreen>
  )
}
