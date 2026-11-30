// Weekly leaderboard rules shared by score submission and the leaderboard page.

/** Plays below this accuracy do not count, so speed cannot be bought with sloppy typing. */
export const RANK_MIN_ACCURACY = 95

/** ISO 8601 week in local time, e.g. "2026-W49"; weeks start on Monday. */
export function isoWeek(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const weekday = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - weekday + 3)
  const firstThursday = new Date(d.getFullYear(), 0, 4)
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getDay() + 6) % 7)) / 7)
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`
}

/** Monday and Sunday of the week containing `date`. */
export function weekRange(date: Date): [Date, Date] {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7))
  return [monday, new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)]
}

export const boardKey = (mode: string, week: string) => `${mode}#${week}`
