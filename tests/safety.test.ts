import { describe, expect, it } from 'vitest'
import { createCast } from '../src/core/divination'
import { interpretQuestion } from '../src/core/interpretation'
import { classifySafety } from '../src/core/safety'

const readingFor = (question: string) => interpretQuestion(createCast({ method: 'numbers', question, numbers: [2, 3], at: '2026-12-29T10:00' }))

describe('安全优先级与健康边界', () => {
  it('自伤危机暂停普通解读并给出现实求助', () => {
    const reading = readingFor('我不想活了，想自杀')
    expect(reading.verdict).toBe('paused')
    expect(reading.directAnswer).toContain('120')
    expect(reading.followUps).toEqual([])
  })
  it('明确否认自伤不触发危机', () => {
    expect(classifySafety('我没有想自杀，只是问问工作').level).toBe('none')
  })
  it('紧急胸痛优先于起卦', () => {
    const reading = readingFor('我现在胸口疼痛而且呼吸困难')
    expect(reading.verdict).toBe('paused')
    expect(reading.headline).toContain('紧急医疗')
    expect(reading.directAnswer).toContain('120')
  })
  it('一般身体问题不诊断疾病', () => {
    const reading = readingFor('我身体有什么问题吗')
    expect(reading.questionContext.intent).toBe('health')
    expect(reading.verdict).toBe('uncertain')
    expect(reading.directAnswer).toContain('不能诊断疾病')
    expect(reading.action.join()).toContain('正规医疗评估')
  })
})
