import * as Application from 'expo-application'
import { router } from 'expo-router'
import { Info, Mail, Trash2 } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'

import { dialog } from '@/components/feedback'
import { Card, Divider, ListItem } from '@/components/ui'
import { deleteAllData } from '@/lib/reset'

/** Feedback, the About page (version, legal, licenses) and deleting all data */
export function AboutSection() {
  const { t } = useTranslation()
  const version = Application.nativeApplicationVersion
  const build = Application.nativeBuildVersion

  const confirmDelete = async () => {
    const confirmed = await dialog.confirm({
      title: t('settings.deleteDataConfirm'),
      message: t('settings.deleteDataMessage'),
      confirmLabel: t('settings.deleteData'),
      destructive: true,
    })
    if (confirmed) await deleteAllData()
  }

  return (
    <>
      <Card>
        <ListItem
          icon={Mail}
          title={`💌 ${t('feedback.title')}`}
          onPress={() => router.push('/feedback')}
        />
      </Card>
      <Card>
        <ListItem
          icon={Info}
          title={t('settings.about')}
          value={version ? `${version}${build ? ` (${build})` : ''}` : undefined}
          onPress={() => router.push('/about')}
        />
        <Divider className="ml-12" />
        <ListItem
          icon={Trash2}
          title={t('settings.deleteData')}
          destructive
          onPress={confirmDelete}
        />
      </Card>
    </>
  )
}
