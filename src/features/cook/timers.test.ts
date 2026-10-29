import { pauseTimer, resetTimer, runningSteps, settleTimers, startTimer, timerLeft } from './timers'

describe('step timers', () => {
  it('runs, pauses and resumes from where it stopped', () => {
    let timers = startTimer({}, 2, 300, 0)
    expect(timerLeft(timers[2]!, 60_000)).toBe(240_000)
    timers = pauseTimer(timers, 2, 60_000)
    expect(timerLeft(timers[2]!, 999_999)).toBe(240_000)
    timers = startTimer(timers, 2, 300, 100_000)
    expect(timers[2]!.endsAt).toBe(340_000)
  })

  it('keeps several steps running at once, soonest first', () => {
    let timers = startTimer({}, 1, 600, 0)
    timers = startTimer(timers, 4, 120, 0)
    timers = startTimer(timers, 3, 60, 0)
    timers = pauseTimer(timers, 3, 10_000)
    expect(runningSteps(timers)).toEqual([4, 1])
    expect(runningSteps(resetTimer(timers, 4))).toEqual([1])
  })

  it('settles timers that ran out and starts a finished one over', () => {
    const timers = startTimer(startTimer({}, 0, 60, 0), 1, 600, 0)
    expect(settleTimers(timers, 30_000)).toEqual({ finished: [], timers })
    const { finished, timers: next } = settleTimers(timers, 61_000)
    expect(finished).toEqual([0])
    expect(next[0]).toMatchObject({ left: 0, endsAt: null })
    expect(startTimer(next, 0, 60, 70_000)[0]!.endsAt).toBe(130_000)
  })
})
