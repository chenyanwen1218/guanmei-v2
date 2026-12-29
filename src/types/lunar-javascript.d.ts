declare module 'lunar-javascript' {
  export interface LunarDate {
    getYear(): number
    getMonth(): number
    getDay(): number
    getYearZhi(): string
    getMonthZhi(): string
    getYearInGanZhi(): string
    getMonthInGanZhi(): string
    getDayInGanZhi(): string
    getMonthInChinese(): string
    getDayInChinese(): string
  }
  export class SolarDate {
    getYear(): number
    getMonth(): number
    getDay(): number
    next(days: number): SolarDate
    getLunar(): LunarDate
  }
  export const Solar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): SolarDate
  }
}
