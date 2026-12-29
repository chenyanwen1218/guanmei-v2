import { describe, expect, it } from 'vitest'
import { parseCivilDateTime } from '../src/core/calendar'

describe('历法输入与换日', () => {
  it('拒绝不存在的日期与尾随字符', () => {
    expect(() => parseCivilDateTime('2025-02-30T10:00')).toThrow()
    expect(() => parseCivilDateTime('2025-01-01T10:00junk')).toThrow()
    expect(() => parseCivilDateTime('2025-01-01T10:00\n')).toThrow()
    expect(() => parseCivilDateTime('2100-01-01T10:00')).toThrow()
  })
  it('ISO 时间换算为北京时间', () => {
    const context = parseCivilDateTime('2025-01-15T16:00:00Z')
    expect(context.solarDate).toBe('2025-01-16 00:00')
    expect(context.hourBranch).toBe('子')
  })
  it('子时换日与自然日产生明确不同日数', () => {
    const zi = parseCivilDateTime('2025-01-16T23:30', 'zi-change')
    const natural = parseCivilDateTime('2025-01-16T23:30', 'natural-day')
    expect(zi.lunarDate).not.toBe(natural.lunarDate)
    expect(zi.dayNumber).toBe(natural.dayNumber + 1)
    expect(zi.hourBranch).toBe('子')
  })
})
