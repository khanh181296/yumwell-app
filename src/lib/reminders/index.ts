import * as Notifications from 'expo-notifications'

export type MealReminder = { id: string; date: Date; title: string; body: string; url: string }

/** Alerts the open app already shows itself, such as a cooking timer ringing on screen */
const IN_APP_KIND = 'in-app'

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const inApp = notification.request.content.data?.kind === IN_APP_KIND
    return {
      shouldShowBanner: !inApp,
      shouldShowList: !inApp,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }
  },
})

/**
 * Books a one-off alert for when the app is in the background. It is skipped without
 * asking when notifications are off, so a running timer never interrupts with a prompt.
 */
export async function scheduleAlert(id: string, date: Date, title: string, body: string) {
  try {
    const { status } = await Notifications.getPermissionsAsync()
    if (status !== 'granted') return
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, sound: true, data: { kind: IN_APP_KIND } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    })
  } catch {
    // An alert that cannot be booked only loses the background ring; the on-screen timer still works
  }
}

export async function cancelAlert(id: string) {
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)
}

/** Ask for permission (once) and schedule the given reminders. */
export async function enableMealReminders(reminders: MealReminder[]) {
  let { status } = await Notifications.getPermissionsAsync()
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status
  if (status !== 'granted') return false
  await scheduleMealReminders(reminders)
  return true
}

/** Replaces every scheduled reminder with `reminders`, one notification each. */
export async function scheduleMealReminders(reminders: MealReminder[]) {
  await disableMealReminders()
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: { title: reminder.title, body: reminder.body, data: { url: reminder.url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.date },
    })
  }
}

/** Cancels the meal reminders, leaving any running cooking timer's alert in place */
export async function disableMealReminders() {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync()
    await Promise.all(
      scheduled
        .filter((request) => request.content.data?.kind !== IN_APP_KIND)
        .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
    )
  } catch {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined)
  }
}

/** Opens the screen a tapped reminder points to, including when it launched the app. */
export function onReminderOpened(open: (url: string) => void) {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const url = response?.notification.request.content.data?.url
    if (typeof url === 'string') open(url)
  }
  void Notifications.getLastNotificationResponseAsync().then(handle)
  const subscription = Notifications.addNotificationResponseReceivedListener(handle)
  return () => subscription.remove()
}
