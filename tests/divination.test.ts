import { describe, expect, it } from 'vitest'
import { createCast } from '../src/core/divination'
import { getChangedHexagram, getHexagram, getNuclearHexagram } from '../src/core/hexagrams'
import { movingLineFromTotal, numberToTrigram } from '../src/core/trigram'

const at = '2026-12-29T10:00'

describe('先天卦数与卦象', () => {
  it('先天数八取坤，余数为零时取八', () => {
    expect(numberToTrigram(1).name).toBe('乾')
    expect(numberToTrigram(8).name).toBe('坤')
    expect(numberToTrigram(16).name).toBe('坤')
  })
  it('动爻余六只表示上爻单独变化', () => {
    expect(movingLineFromTotal(6)).toBe(6)
    expect(movingLineFromTotal(12)).toBe(6)
    const original = getHexagram(1, 1)
    const changed = getChangedHexagram(original, 6)
    expect(changed.lines).toEqual([1, 1, 1, 1, 1, 0])
  })
  it('互卦取二三四为下、三四五为上', () => {
    const hexagram = getHexagram(1, 3)
    expect(getNuclearHexagram(hexagram).lines).toEqual([0, 1, 1, 1, 1, 1])
  })
})

describe('起卦计算', () => {
  it('观梅占固定算例吻合', () => {
    const cast = createCast({ method: 'time', question: '观梅占', at: '2025-01-16T16:00', dayBoundary: 'natural-day' })
    expect(cast.calculation).toMatchObject({ upperNumber: 34, lowerNumber: 43, movingNumber: 43, upperRemainder: 2, lowerRemainder: 3, movingRemainder: 1 })
    expect(cast.original.fullName).toBe('泽火革')
    expect(cast.nuclear.fullName).toBe('天风姤')
    expect(cast.changed.fullName).toBe('泽山咸')
    expect(cast.movingLine).toBe(1)
    expect([cast.body.name, cast.use.name, cast.relation.kind]).toEqual(['兑', '离', '用克体'])
  })
  it('牡丹占固定算例吻合', () => {
    const cast = createCast({ method: 'time', question: '牡丹占', at: '2025-04-13T06:00', dayBoundary: 'natural-day' })
    expect(cast.original.fullName).toBe('天风姤')
    expect(cast.nuclear.fullName).toBe('乾为天')
    expect(cast.changed.fullName).toBe('火风鼎')
    expect(cast.movingLine).toBe(5)
    expect([cast.body.name, cast.use.name]).toEqual(['巽', '乾'])
  })
  it('两数起卦可核对且同输入同结果', () => {
    const input = { method: 'numbers' as const, question: '工作能不能推进', at, numbers: [2, 3] as [number, number] }
    const first = createCast(input)
    const second = createCast(input)
    expect(first.calculation.upperRemainder).toBe(2)
    expect(first.calculation.lowerRemainder).toBe(3)
    expect(first.calculation.movingRemainder).toBe(5)
    expect(first.original.lines).toEqual(second.original.lines)
    expect(first.id).toBe(second.id)
  })
  it('汉字起卦使用真实笔画且可复现', () => {
    const input = { method: 'characters' as const, question: '这件事如何', at, characters: '天地' }
    const first = createCast(input)
    const second = createCast(input)
    expect(first.calculation.upperNumber).toBe(4)
    expect(first.calculation.lowerNumber).toBe(6)
    expect(first.movingLine).toBe(4)
    expect(first.original.lines).toEqual(second.original.lines)
  })
  it('随机种子可复现且不同种子通常不同', () => {
    const first = createCast({ method: 'random', question: '随机问事', at, seed: 12345 })
    const second = createCast({ method: 'random', question: '随机问事', at, seed: 12345 })
    const third = createCast({ method: 'random', question: '随机问事', at, seed: 54321 })
    expect(first.calculation).toEqual(second.calculation)
    expect(first.original.lines).toEqual(second.original.lines)
    expect(first.original.lines).not.toEqual(third.original.lines)
  })
  it('拒绝空问题、非法数字和未收录字符', () => {
    expect(() => createCast({ method: 'numbers', question: '', at, numbers: [1, 2] })).toThrow()
    expect(() => createCast({ method: 'numbers', question: '测试', at, numbers: [0, 2] })).toThrow()
    expect(() => createCast({ method: 'characters', question: '测试', at, characters: 'A中' })).toThrow()
  })
})
