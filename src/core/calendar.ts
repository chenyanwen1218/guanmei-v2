import { Solar } from 'lunar-javascript'
import { BRANCHES, branchNumber } from './trigram'
import type { CalendarContext } from './types'

const pad = (value: number) => String(value).padStart(2, '0')
const LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})?$/

export function beijingNowInput(now = new Date()): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 16)
}

export function displayCivilTime(value: string): string {
  return value.slice(0, 16).replace('T', ' ').replaceAll('-', '.')
}

interface CivilParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

function validCalendarDate(parts: CivilParts): boolean {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second))
  return date.getUTCFullYear() === parts.year
    && date.getUTCMonth() === parts.month - 1
    && date.getUTCDate() === parts.day
    && parts.hour >= 0 && parts.hour <= 23
    && parts.minute >= 0 && parts.minute <= 59
    && parts.second >= 0 && parts.second <= 59
}

export function parseCivilDateTime(value: string, dayBoundary: 'zi-change' | 'natural-day' = 'zi-change'): CalendarContext {
  if (typeof value !== 'string' || value.trim() !== value) throw new RangeError('请填写完整的起卦日期与时间。')
  const match = LOCAL_PATTERN.exec(value)
  if (!match) throw new RangeError('日期格式须为 YYYY-MM-DDTHH:mm。')
  const original: CivilParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6] ?? 0),
  }
  if (original.year < 1901 || original.year > 2099) throw new RangeError('本版历法支持 1901 至 2099 年。')
  if (!validCalendarDate(original)) throw new RangeError('这个日期或时间不存在，请重新填写。')
  if (!['zi-change', 'natural-day'].includes(dayBoundary)) throw new RangeError('请选择有效的换日规则。')

  const zone = match[8]
  let parts = original
  if (zone) {
    if (zone !== 'Z') {
      const [offsetHour, offsetMinute] = zone.slice(1).split(':').map(Number)
      if (offsetHour > 23 || offsetMinute > 59) throw new RangeError('时区偏移无效。')
    }
    const timestamp = Date.parse(value)
    if (!Number.isFinite(timestamp)) throw new RangeError('无法读取这个时间。')
    const beijing = new Date(timestamp + 8 * 60 * 60 * 1000)
    parts = {
      year: beijing.getUTCFullYear(),
      month: beijing.getUTCMonth() + 1,
      day: beijing.getUTCDate(),
      hour: beijing.getUTCHours(),
      minute: beijing.getUTCMinutes(),
      second: beijing.getUTCSeconds(),
    }
    if (parts.year < 1901 || parts.year > 2099) throw new RangeError('换算后的北京时间超出 1901 至 2099 年。')
  }

  const solar = Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second)
  const assigned = dayBoundary === 'zi-change' && parts.hour >= 23 ? solar.next(1) : solar
  const lunar = assigned.getLunar()
  const lunarMonth = lunar.getMonth()
  const monthNumber = Math.abs(lunarMonth)
  const yearBranch = lunar.getYearZhi()
  const hourNumber = Math.floor((parts.hour + 1) / 2) % 12 + 1
  const hourBranch = BRANCHES[hourNumber - 1]
  const monthBranch = BRANCHES[(monthNumber + 1) % 12]

  return {
    inputAt: value,
    solarDate: `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`,
    lunarDate: `${lunar.getYearInGanZhi()}年 农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    ganZhiDay: `${lunar.getDayInGanZhi()}日`,
    yearBranch,
    monthBranch,
    hourBranch,
    yearNumber: branchNumber(yearBranch),
    monthNumber,
    dayNumber: lunar.getDay(),
    hourNumber,
    dayBoundary,
  }
}
