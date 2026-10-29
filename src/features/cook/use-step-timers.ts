import * as Haptics from 'expo-haptics'
import { useCallback, useEffect, useRef, useState } from 'react'

import { cancelAlert, scheduleAlert } from '@/lib/reminders'

import {
  pauseTimer,
  resetTimer,
  runningSteps,
  settleTimers,
  startTimer,
  type StepTimers,
} from './timers'

const alertId = (step: number) => `cook-timer-${step}`

/**
 * Every step timer of one cooking session. Timers keep running while the cook reads other
 * steps, and each one also books a notification so it still rings if the app is in the
 * background, where JavaScript timers stop.
 */
export function useStepTimers({
  onDone,
  alert,
}: {
  onDone: (step: number) => void
  alert: (step: number) => { title: string; body: string }
}) {
  const [timers, setTimers] = useState<StepTimers>({})
  const [now, setNow] = useState(() => Date.now())
  const timersRef = useRef(timers)
  const onDoneRef = useRef(onDone)
  const alertRef = useRef(alert)
  useEffect(() => {
    timersRef.current = timers
    onDoneRef.current = onDone
    alertRef.current = alert
  })

  const running = runningSteps(timers).length > 0
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const time = Date.now()
      const { finished, timers: next } = settleTimers(timersRef.current, time)
      setNow(time)
      if (!finished.length) return
      timersRef.current = next
      setTimers(next)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
      for (const step of finished) {
        void cancelAlert(alertId(step))
        onDoneRef.current(step)
      }
    }, 250)
    return () => clearInterval(id)
  }, [running])

  // Leaving the cooking screen cancels the alarms still booked
  useEffect(
    () => () => {
      for (const step of runningSteps(timersRef.current)) void cancelAlert(alertId(step))
    },
    [],
  )

  const start = useCallback((step: number, seconds: number) => {
    const time = Date.now()
    const next = startTimer(timersRef.current, step, seconds, time)
    timersRef.current = next
    setTimers(next)
    setNow(time)
    const { title, body } = alertRef.current(step)
    void scheduleAlert(alertId(step), new Date(next[step]!.endsAt!), title, body)
  }, [])

  const pause = useCallback((step: number) => {
    const next = pauseTimer(timersRef.current, step, Date.now())
    timersRef.current = next
    setTimers(next)
    void cancelAlert(alertId(step))
  }, [])

  const reset = useCallback((step: number) => {
    const next = resetTimer(timersRef.current, step)
    timersRef.current = next
    setTimers(next)
    void cancelAlert(alertId(step))
  }, [])

  return { timers, now, start, pause, reset }
}
