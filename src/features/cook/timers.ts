/** A step's timer: counting down while `endsAt` is set, paused with `left` otherwise */
export type StepTimer = { total: number; left: number; endsAt: number | null }

export type StepTimers = Record<number, StepTimer>

export const timerLeft = (timer: StepTimer, now: number) =>
  timer.endsAt === null ? timer.left : Math.max(0, timer.endsAt - now)

/** Starts or resumes a step's timer; a finished one starts over */
export function startTimer(timers: StepTimers, step: number, seconds: number, now: number) {
  const current = timers[step]
  const left = current && current.left > 0 ? current.left : seconds * 1000
  return { ...timers, [step]: { total: seconds * 1000, left, endsAt: now + left } }
}

export function pauseTimer(timers: StepTimers, step: number, now: number): StepTimers {
  const current = timers[step]
  if (!current || current.endsAt === null) return timers
  return { ...timers, [step]: { ...current, left: timerLeft(current, now), endsAt: null } }
}

export function resetTimer(timers: StepTimers, step: number): StepTimers {
  const { [step]: _removed, ...rest } = timers
  return rest
}

/** Timers that ran out by `now`, and the timers with those marked as finished */
export function settleTimers(timers: StepTimers, now: number) {
  const finished: number[] = []
  const next: StepTimers = { ...timers }
  for (const [key, timer] of Object.entries(timers)) {
    if (timer.endsAt !== null && timer.endsAt <= now) {
      finished.push(Number(key))
      next[Number(key)] = { ...timer, left: 0, endsAt: null }
    }
  }
  return { finished, timers: finished.length ? next : timers }
}

/** Steps whose timer is counting down, soonest to finish first */
export const runningSteps = (timers: StepTimers) =>
  Object.entries(timers)
    .filter(([, timer]) => timer.endsAt !== null)
    .sort(([, a], [, b]) => a.endsAt! - b.endsAt!)
    .map(([key]) => Number(key))
