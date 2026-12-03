// Chill portions of a winter, counted from the hourly temperature of a vineyard station. A season runs from 1 November to
// 31 March of the next year and is named by the year it starts in.
export const TIME_ZONE = "Asia/Jerusalem"
export const COLD_BELOW = 7
export const COOL_UP_TO = 10
export const WARM_ABOVE = 18
// A day that is not over yet is shown but marked as partial.
const HOURS_IN_DAY = 24

export const CHILL_RULES: string[] = [
  "עונה נספרת מ-1 בנובמבר עד 31 במרץ של השנה הבאה, ונקראת על שם השנה שבה התחילה.",
  `לכל שעה: מתחת ל-${COLD_BELOW} מעלות נקודה אחת; מ-${COLD_BELOW} ועד ${COOL_UP_TO} מעלות חצי נקודה; מעל ${COOL_UP_TO} ועד ${WARM_ABOVE} מעלות אין תוספת; מעל ${WARM_ABOVE} מעלות מורידים נקודה.`,
  "הנקודות מסוכמות לכל יממה. סכום יומי אינו יורד מתחת לאפס.",
  "מנות הקור המצטברות הן סכום הימים מתחילת העונה.",
  "טמפרטורת שעה היא ממוצע הדגימות של התחנה באותה שעה. שעה שאין בה דגימה אינה מוסיפה ואינה מורידה.",
  "ההשוואה לממוצע הרב שנתי מוצגת כשיש נתונים של עונות קודמות, והיא ממוצע המצטבר באותו תאריך.",
]

export function pointsForTemperature(celsius: number): number {
  if (celsius < COLD_BELOW) return 1
  if (celsius <= COOL_UP_TO) return 0.5
  if (celsius <= WARM_ABOVE) return 0
  return -1
}

export type ChillSample = { recordedAt: Date; temperatureC: number }

export type ChillDay = {
  // "YYYY-MM-DD" in Israel time.
  date: string
  // Hours of the day that have a sample, and how they divide between the temperature ranges.
  hours: number
  cold: number
  cool: number
  mild: number
  warm: number
  points: number
  cumulative: number
}

export type ChillSeason = {
  days: ChillDay[]
  total: number
  daysWithData: number
  hoursMeasured: number
  // Hours with no sample between the first day with data and the last hour that has passed.
  hoursMissing: number
  firstDate: string | null
  lastDate: string | null
}

const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })

export function localHour(at: Date): { date: string; hour: number } {
  const map = Object.fromEntries(parts.formatToParts(at).map((part) => [part.type, part.value]))
  return { date: `${map.year}-${map.month}-${map.day}`, hour: Number(map.hour) }
}

export function seasonStart(year: number): string {
  return `${year}-11-01`
}

export function seasonEnd(year: number): string {
  return `${year + 1}-03-31`
}

// The season a day belongs to, or null from April to October, which no season counts.
export function seasonOf(date: string): number | null {
  const [year, month] = date.split("-").map(Number)
  if (month >= 11) return year
  if (month <= 3) return year - 1
  return null
}

export function nextDay(date: string): string {
  const day = new Date(`${date}T12:00:00Z`)
  day.setUTCDate(day.getUTCDate() + 1)
  return day.toISOString().slice(0, 10)
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

// The days of a season from 1 November up to today or the end of the season, with the points of each and the running total.
export function computeSeason(samples: ChillSample[], year: number, now: Date): ChillSeason {
  const byHour = new Map<string, { sum: number; count: number }>()
  for (const sample of samples) {
    const { date, hour } = localHour(sample.recordedAt)
    if (seasonOf(date) !== year) continue
    const key = `${date}|${hour}`
    const entry = byHour.get(key) ?? { sum: 0, count: 0 }
    entry.sum += sample.temperatureC
    entry.count += 1
    byHour.set(key, entry)
  }
  const byDate = new Map<string, number[]>()
  for (const [key, entry] of byHour) {
    const date = key.split("|")[0]
    byDate.set(date, [...(byDate.get(date) ?? []), entry.sum / entry.count])
  }

  const today = localHour(now)
  const last = today.date < seasonEnd(year) ? today.date : seasonEnd(year)
  const days: ChillDay[] = []
  let cumulative = 0
  for (let date = seasonStart(year); date <= last; date = nextDay(date)) {
    const temps = byDate.get(date) ?? []
    let cold = 0
    let cool = 0
    let mild = 0
    let warm = 0
    let sum = 0
    for (const temperature of temps) {
      const points = pointsForTemperature(temperature)
      sum += points
      if (points === 1) cold += 1
      else if (points === 0.5) cool += 1
      else if (points === 0) mild += 1
      else warm += 1
    }
    const points = Math.max(0, sum)
    cumulative = round1(cumulative + points)
    days.push({ date, hours: temps.length, cold, cool, mild, warm, points, cumulative })
  }

  const withData = days.filter((day) => day.hours > 0)
  const firstDate = withData[0]?.date ?? null
  const hoursMissing = firstDate
    ? days
        .filter((day) => day.date >= firstDate)
        .reduce((sum, day) => {
          const passed = day.date === today.date ? today.hour : HOURS_IN_DAY
          return sum + Math.max(0, passed - day.hours)
        }, 0)
    : 0

  return {
    days,
    total: days.length > 0 ? days[days.length - 1].cumulative : 0,
    daysWithData: withData.length,
    hoursMeasured: withData.reduce((sum, day) => sum + day.hours, 0),
    hoursMissing,
    firstDate,
    lastDate: withData[withData.length - 1]?.date ?? null,
  }
}

// A previous season counts towards the average only when it has data on at least this share of its days up to the date.
const MIN_DATA_SHARE = 0.8

export type AveragePoint = { date: string; average: number | null }

// The average of the running totals of previous seasons on the same day of the year, for each day of the season shown.
export function multiYearAverage(days: ChillDay[], previous: ChillSeason[]): AveragePoint[] {
  const indexed = previous.map((season) => {
    const byDay = new Map<string, { cumulative: number; share: number }>()
    let withData = 0
    season.days.forEach((day, index) => {
      if (day.hours > 0) withData += 1
      byDay.set(day.date.slice(5), { cumulative: day.cumulative, share: withData / (index + 1) })
    })
    return byDay
  })

  return days.map((day) => {
    const values = indexed.flatMap((byDay) => {
      const entry = byDay.get(day.date.slice(5))
      return entry && entry.share >= MIN_DATA_SHARE ? [entry.cumulative] : []
    })
    return { date: day.date, average: values.length > 0 ? round1(values.reduce((sum, value) => sum + value, 0) / values.length) : null }
  })
}
