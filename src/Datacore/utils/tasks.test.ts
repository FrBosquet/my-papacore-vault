import type { MarkdownPage } from '@blacksmithgu/datacore'
import { DateTime } from 'luxon'
import {
  getDateFromWeekTag,
  getDateFromYearAndWeek,
  getFileNameFromTag,
  getLastDayOfWeektag,
  getLastWeekTags,
  getPathFromTag,
  getTagFromFileName,
  getTaskComplexity,
  getTasksByMoment,
  getTaskType,
  getTaskWeekTagFromDate,
  getWeekTagWithOffset,
  groupTasksByDoneRecency,
  isCarryoverTag,
  isWeekTag,
  retagToWeek,
  summarizeComplexity,
  summarizeWeeks,
  unassignWeekTags,
} from './tasks'

describe('tasks utils', () => {
  describe('Week tags', () => {
    it('should create a Datetime from week and year', () => {
      const date = getDateFromYearAndWeek(2025, 5)
      expect(date).toEqual(
        DateTime.fromObject({
          weekYear: 2025,
          weekNumber: 5,
        })
      )
    })

    it('should stay in the given year when creating a Datetime from week and year', () => {
      const date = getDateFromYearAndWeek(2025, 1)
      expect(date.year).toBe(2025)
    })

    it('should detect a week tag', () => {
      expect(isWeekTag('2025-W01')).toBe(true)
      expect(isWeekTag('2025-2026')).toBe(false)
    })

    it('should detect a carryover tag', () => {
      expect(isCarryoverTag('carryover-2025-W01')).toBe(true)
      expect(isCarryoverTag('2025-W01')).toBe(false)
    })

    it('should not detect a week tag in a carryover tag', () => {
      expect(isWeekTag('carryover-2025-W01')).toBe(false)
    })

    it('should transform a date to a week tag', () => {
      const date = DateTime.fromObject({
        weekYear: 2025,
        weekNumber: 5,
      })
      const tag = getTaskWeekTagFromDate(date)
      expect(tag).toBe('2025-W05')
    })

    it('should use the year of the week around New Year', () => {
      const tag = (iso: string) => getTaskWeekTagFromDate(DateTime.fromISO(iso))
      expect(tag('2025-12-28')).toBe('2025-W52')
      expect(tag('2025-12-29')).toBe('2026-W01')
      expect(tag('2026-12-31')).toBe('2026-W53')
      expect(tag('2027-01-01')).toBe('2026-W53')
      expect(tag('2027-01-03')).toBe('2026-W53')
      expect(tag('2027-01-04')).toBe('2027-W01')
    })

    it('should go back to the same tag from its date', () => {
      for (const tag of [
        '2025-W01',
        '2026-W01',
        '2026-W53',
        '2027-W01',
      ] as const) {
        expect(getTaskWeekTagFromDate(getDateFromWeekTag(tag))).toBe(tag)
      }
    })

    it('should transform a week tag to a date', () => {
      const date = getDateFromWeekTag('2026-W08')
      expect(date).toEqual(
        DateTime.fromObject({
          weekYear: 2026,
          weekNumber: 8,
        })
      )
    })

    it('should allow to go forward or backward in weeks', () => {
      const date = getDateFromWeekTag('2026-W08').plus({ weeks: 1 })
      expect(getTaskWeekTagFromDate(date)).toBe('2026-W09')
    })

    it('should return the previous and next week tags', () => {
      expect(getWeekTagWithOffset('2026-W08', -1)).toBe('2026-W07')
      expect(getWeekTagWithOffset('2026-W08', 1)).toBe('2026-W09')
    })

    it('should cross years when moving between weeks', () => {
      // 2025 has 52 ISO weeks and 2026 has 53
      expect(getWeekTagWithOffset('2025-W52', 1)).toBe('2026-W01')
      expect(getWeekTagWithOffset('2026-W01', -1)).toBe('2025-W52')
      expect(getWeekTagWithOffset('2026-W52', 1)).toBe('2026-W53')
      expect(getWeekTagWithOffset('2026-W53', 1)).toBe('2027-W01')
      expect(getWeekTagWithOffset('2027-W01', -1)).toBe('2026-W53')
    })

    it('should return the last day of a week tag', () => {
      const date = getLastDayOfWeektag('2026-W08')
      expect(date).toHaveProperty('weekYear', 2026)
      expect(date).toHaveProperty('weekNumber', 8)
      expect(date).toHaveProperty('weekday', 7)
    })

    it('should compose the filename from the tag', () => {
      const fileName = getFileNameFromTag('2026-W08')
      expect(fileName).toBe('2026 Week 8')
    })

    it('should compose the file path from the tag', () => {
      const path = getPathFromTag('2026-W08')
      expect(path).toBe('Weeks/2026/2026 Week 8.md')
    })

    it('should compose the tag from the file name', () => {
      const tag = getTagFromFileName('2026 Week 8.md')
      expect(tag).toBe('2026-W08')
    })

    it('should turn the previous week tag into a carryover tag', () => {
      expect(retagToWeek(['2026-W41', 'focus'], '2026-W42')).toEqual([
        'carryover-2026-W41',
        'focus',
        '2026-W42',
      ])
    })
  })

  describe('groupTasksByDoneRecency', () => {
    it('orders tasks by done date and splits them when the week changes', () => {
      const now = DateTime.fromISO('2026-11-12T12:00:00', { zone: 'local' })
      const task = (name: string, done?: string) =>
        ({
          $name: name,
          $frontmatter: done
            ? {
                done: {
                  value: DateTime.fromISO(done, { zone: 'local' }),
                },
              }
            : {},
        }) as MarkdownPage

      const groups = groupTasksByDoneRecency(
        [
          task('Octubre tarde', '2026-10-18'),
          task('Hoy tarde', '2026-11-12'),
          task('Semana pasada', '2026-11-03'),
          task('Octubre pronto', '2026-10-02'),
          task('Hoy', '2026-11-12'),
          task('Sin cerrar'),
          task('Hace tres', '2026-10-20'),
        ],
        now
      )

      expect(groups.map((group) => group.label)).toEqual([
        'Esta semana',
        'La semana pasada',
        'Hace 3 semanas',
        'Hace un mes',
        'Sin fecha',
      ])
      expect(groups[0].tasks.map((item) => item.$name)).toEqual([
        'Hoy',
        'Hoy tarde',
      ])
      expect(groups[3].tasks.map((item) => item.$name)).toEqual([
        'Octubre tarde',
        'Octubre pronto',
      ])
    })
  })

  describe('getTasksByMoment', () => {
    it('keeps discarded tasks out of every other bucket', () => {
      const task = (name: string, frontmatter: Record<string, unknown>) =>
        ({
          $name: name,
          $frontmatter: Object.fromEntries(
            Object.entries(frontmatter).map(([key, value]) => [key, { value }])
          ),
        }) as MarkdownPage

      const buckets = getTasksByMoment(
        [
          task('Pendiente', { status: 'backlog' }),
          task('Esta semana', { status: 'this-week', tags: ['2026-W50'] }),
          task('Descartada', {
            status: 'discarded',
            done: DateTime.fromISO('2026-12-10'),
          }),
          task('Descartada con semana', {
            status: 'discarded',
            tags: ['2026-W50'],
          }),
        ],
        '2026-W50'
      )

      expect(buckets.discarded.map((item) => item.$name)).toEqual([
        'Descartada',
        'Descartada con semana',
      ])
      expect(buckets.nonWeek.map((item) => item.$name)).toEqual(['Pendiente'])
      expect(buckets.present.map((item) => item.$name)).toEqual(['Esta semana'])
      expect(buckets.past).toEqual([])
    })
  })

  describe('type and complexity', () => {
    const task = (frontmatter: Record<string, unknown>) =>
      ({
        $name: 'Tarea',
        $frontmatter: Object.fromEntries(
          Object.entries(frontmatter).map(([key, value]) => [key, { value }])
        ),
      }) as MarkdownPage

    it('reads a known type and ignores anything else', () => {
      expect(getTaskType(task({ type: 'bug' }))).toBe('bug')
      expect(getTaskType(task({ type: 'chore' }))).toBe('chore')
      expect(getTaskType(task({ type: 'other' }))).toBeUndefined()
      expect(getTaskType(task({}))).toBeUndefined()
    })

    it('reads a fibonacci complexity, also when stored as text', () => {
      expect(getTaskComplexity(task({ complexity: 0.5 }))).toBe(0.5)
      expect(getTaskComplexity(task({ complexity: '8' }))).toBe(8)
      expect(getTaskComplexity(task({ complexity: 4 }))).toBeUndefined()
      expect(getTaskComplexity(task({ complexity: '' }))).toBeUndefined()
      expect(getTaskComplexity(task({}))).toBeUndefined()
    })

    it('sums hours per type and completed hours, skipping discarded ones', () => {
      const summary = summarizeComplexity([
        task({ type: 'bug', complexity: 2, status: 'done' }),
        task({ type: 'bug', complexity: 3, status: 'ongoing' }),
        task({ type: 'feature', complexity: 8, status: 'in-review' }),
        task({ complexity: 0.5, status: 'this-week' }),
        task({ type: 'chore', status: 'this-week' }),
        task({ type: 'chore', complexity: 5, status: 'discarded' }),
      ])

      expect(summary).toEqual({
        total: 13.5,
        completed: 10,
        byType: { bug: 5, improvement: 0, feature: 8, chore: 0, none: 0.5 },
        unestimated: 1,
      })
    })

    it('splits each week into completed, pending and carried over hours', () => {
      const loads = summarizeWeeks(
        [
          task({ complexity: 3, status: 'done', tags: ['2026-W49'] }),
          task({
            complexity: 5,
            status: 'in-review',
            tags: ['carryover-2026-W49', '2026-W50'],
          }),
          task({ complexity: 2, status: 'ongoing', tags: ['2026-W50'] }),
          task({ status: 'this-week', tags: ['2026-W50'] }),
          task({
            complexity: 8,
            status: 'discarded',
            tags: ['carryover-2026-W50'],
          }),
          task({ complexity: 1, status: 'done', tags: ['2026-W40'] }),
        ],
        ['2026-W49', '2026-W50']
      )

      expect(loads).toEqual([
        {
          tag: '2026-W49',
          completed: 3,
          pending: 0,
          carriedOver: 5,
          unestimated: 0,
        },
        {
          tag: '2026-W50',
          completed: 5,
          pending: 2,
          carriedOver: 0,
          unestimated: 1,
        },
      ])
    })

    it('does not count a carryover of a week the task is still in', () => {
      const [load] = summarizeWeeks(
        [
          task({
            complexity: 2,
            status: 'this-week',
            tags: ['carryover-2026-W50', '2026-W50'],
          }),
        ],
        ['2026-W50']
      )

      expect(load.carriedOver).toBe(0)
      expect(load.pending).toBe(2)
    })

    it('lists the last week tags oldest first', () => {
      expect(getLastWeekTags(DateTime.fromISO('2026-12-16'), 3)).toEqual([
        '2026-W49',
        '2026-W50',
        '2026-W51',
      ])
    })

    it('turns the week into a carryover when unassigning', () => {
      expect(
        unassignWeekTags(['devaux', 'carryover-2026-W49', '2026-W50'])
      ).toEqual(['devaux', 'carryover-2026-W49', 'carryover-2026-W50'])
      expect(unassignWeekTags(['carryover-2026-W50', '2026-W50'])).toEqual([
        'carryover-2026-W50',
      ])
      expect(unassignWeekTags(undefined)).toEqual([])
    })
  })
})
