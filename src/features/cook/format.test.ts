import { formatClock } from './format'

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [65, '1:05'],
    [600, '10:00'],
  ])('%i -> %s', (seconds, text) => {
    expect(formatClock(seconds)).toBe(text)
  })
})
