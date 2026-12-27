import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import {
  calculateStreak,
  getCategoryLabel,
  getHabitStats,
  groupByCategory,
  type Habit,
  toHabit,
} from './habits'

describe('habits utils', () => {
  describe('calculateStreak', () => {
    const notes = [
      {
        $path: 'Journal/2026-01-01.md',
      },
      {
        $path: 'Journal/2026-01-03.md',
      },
      {
        $path: 'Journal/2026-01-02.md',
      },
    ] as MarkdownPage[]

    it('should exist', () => {
      expect(calculateStreak).toBeDefined()
    })

    it('should calculate a streak of 3 days', () => {
      const referenceDate = dc.coerce.date('2026-01-03') as DateTime

      const streak = calculateStreak(notes, referenceDate)
      expect(streak).toHaveProperty('type', 'streak')
      expect(streak).toHaveProperty('days', 3)
    })

    it('should calculate a streak of 2 day', () => {
      const referenceDate = dc.coerce.date('2026-01-02') as DateTime

      const streak = calculateStreak(notes, referenceDate)
      expect(streak).toHaveProperty('type', 'streak')
      expect(streak).toHaveProperty('days', 2)
    })

    it('should calculate a streak of 1 day', () => {
      const referenceDate = dc.coerce.date('2026-01-01') as DateTime

      const streak = calculateStreak(notes, referenceDate)
      expect(streak).toHaveProperty('type', 'streak')
      expect(streak).toHaveProperty('days', 1)
    })

    it('should calculate an hiatus', () => {
      const referenceDate = dc.coerce.date('2026-01-07') as DateTime

      const streak = calculateStreak(notes, referenceDate)
      expect(streak).toHaveProperty('type', 'hiatus')
      expect(streak).toHaveProperty('days', 4)
    })

    it('should calculate a never streak', () => {
      const referenceDate = dc.coerce.date('2026-01-05') as DateTime

      const streak = calculateStreak([], referenceDate)
      expect(streak).toHaveProperty('type', 'never')
      expect(streak).toHaveProperty('days', 0)
    })

    it('should calculate a streak of one with only one note', () => {
      const referenceDate = dc.coerce.date('2026-01-01') as DateTime

      const streak = calculateStreak([notes[0]], referenceDate)
      expect(streak).toHaveProperty('type', 'streak')
      expect(streak).toHaveProperty('days', 1)
    })

    it('should calculate a streak of one with mixed list of notes', () => {
      const referenceDate = dc.coerce.date('2026-01-03') as DateTime

      const streak = calculateStreak([notes[0], notes[1]], referenceDate)
      expect(streak).toHaveProperty('type', 'streak')
      expect(streak).toHaveProperty('days', 1)
    })

    it('should be never when the habit was only done after the date', () => {
      const referenceDate = dc.coerce.date('2025-12-31') as DateTime

      const streak = calculateStreak(notes, referenceDate)
      expect(streak).toEqual({ type: 'never', days: 0 })
    })

    it('should not break the streak when the clock changes', () => {
      const streak = calculateStreak(
        ['2026-03-28', '2026-03-29', '2026-03-30'].map(
          (day) => ({ $path: `Journal/${day}.md` }) as MarkdownPage
        ),
        dc.coerce.date('2026-03-30') as DateTime
      )
      expect(streak).toEqual({ type: 'streak', days: 3 })
    })
  })

  const page = (name: string, values: Record<string, unknown>) =>
    ({
      $name: name,
      $path: `Journal/${name}.md`,
      value: (key: string) => values[key],
    }) as unknown as MarkdownPage

  describe('toHabit', () => {
    it('should read the properties of the note', () => {
      const habit = toHabit(
        page('Reading', { label: 'Read', paused: true, skipon: '6,7' })
      )
      expect(habit).toMatchObject({
        key: 'Reading',
        label: 'Read',
        category: 'default',
        paused: true,
        skipon: [6, 7],
      })
    })

    it('should accept empty properties and a numeric skipon', () => {
      const habit = toHabit(page('Reading', { paused: null, skipon: 7 }))
      expect(habit).toMatchObject({
        label: 'Reading',
        paused: false,
        skipon: [7],
      })
    })
  })

  describe('getCategoryLabel', () => {
    it('should translate the known categories and keep the rest', () => {
      expect(getCategoryLabel('digital_life')).toBe('vida digital')
      expect(getCategoryLabel('side_projects')).toBe('side projects')
    })
  })

  describe('groupByCategory', () => {
    it('should sort the categories by name', () => {
      const habits = [
        { key: 'a', category: 'work' },
        { key: 'b', category: 'health' },
        { key: 'c', category: 'work' },
      ] as Habit[]

      expect(groupByCategory(habits)).toEqual([
        ['health', [habits[1]]],
        ['work', [habits[0], habits[2]]],
      ])
    })
  })

  describe('getHabitStats', () => {
    // A Wednesday
    const referenceDate = dc.coerce.date('2026-09-30') as DateTime
    const daily = (day: string, done: unknown = true) =>
      page(day, { Reading: done })
    const reading = { key: 'Reading', skipon: [] }

    it('should be empty for a habit never done', () => {
      const stats = getHabitStats(
        reading,
        [daily('2026-09-30', false), daily('2026-09-29', null)],
        referenceDate
      )
      expect(stats).toEqual({
        streak: { type: 'never', days: 0 },
        bestStreak: 0,
        total: 0,
        lastDone: undefined,
        rate: 0,
      })
    })

    it('should calculate the total, the last day and the best streak', () => {
      const stats = getHabitStats(
        reading,
        ['2026-09-20', '2026-05-02', '2026-05-01', '2026-05-03'].map((day) =>
          daily(day)
        ),
        referenceDate
      )
      expect(stats.total).toBe(4)
      expect(stats.bestStreak).toBe(3)
      expect(stats.lastDone?.toISODate()).toBe('2026-09-20')
      expect(stats.streak).toEqual({ type: 'hiatus', days: 10 })
    })

    it('should calculate the rate over the last 30 days', () => {
      // 09-01 is the first of the 30 days, 08-31 is out
      const stats = getHabitStats(
        reading,
        [daily('2026-09-30'), daily('2026-09-01'), daily('2026-08-31')],
        referenceDate
      )
      expect(stats.rate).toBeCloseTo(2 / 30)
    })

    it('should leave the skipped days of the week out of the rate', () => {
      // 8 weekend days in September 2026; the 26th is a Saturday
      const stats = getHabitStats(
        { key: 'Reading', skipon: [6, 7] },
        [daily('2026-09-30'), daily('2026-09-26')],
        referenceDate
      )
      expect(stats.rate).toBeCloseTo(1 / 22)
    })
  })
})
