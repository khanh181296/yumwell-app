export type MealReminder = { id: string; date: Date; title: string; body: string; url: string }
export const enableMealReminders = async (_reminders: MealReminder[]) => false
export const scheduleMealReminders = async (_reminders: MealReminder[]) => {}
export const disableMealReminders = async () => {}
export const onReminderOpened = (_open: (url: string) => void) => () => {}
export const scheduleAlert = async (_id: string, _date: Date, _title: string, _body: string) => {}
export const cancelAlert = async (_id: string) => {}
