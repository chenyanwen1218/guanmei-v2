import { describe, expect, it } from 'vitest'
import { createCast } from '../src/core/divination'
import { interpretQuestion } from '../src/core/interpretation'
import { parseQuestion } from '../src/core/question'

const at = '2026-12-29T10:00'
const castFor = (question: string, numbers: [number, number] = [2, 3]) => createCast({ method: 'numbers', question, at, numbers })

describe('问题理解与直接解析', () => {
  it('区分今天、明天、后天，即使卦完全相同', () => {
    const today = interpretQuestion(castFor('今天几点睡觉'))
    const tomorrow = interpretQuestion(castFor('明天几点睡觉'))
    const dayAfter = interpretQuestion(castFor('后天几点睡觉'))
    expect(new Set([today.directAnswer, tomorrow.directAnswer, dayAfter.directAnswer]).size).toBe(3)
    expect(new Set([today.action.join(), tomorrow.action.join(), dayAfter.action.join()]).size).toBe(3)
    expect(tomorrow.directAnswer).toContain('明天')
    expect(tomorrow.action.join()).toContain('明晚')
    expect(dayAfter.directAnswer).toContain('后天')
  })
  it('醒来问题不会被解释成入睡', () => {
    const wake = interpretQuestion(castFor('明天几点睡醒'))
    expect(wake.questionContext.intent).toBe('wake')
    expect(wake.directAnswer).toContain('醒来')
    expect(wake.directAnswer).toContain('不是几点入睡')
    expect(wake.action.join()).toContain('明天')
  })
  it('外甥女中考保留代问对象与成绩主题', () => {
    const reading = interpretQuestion(castFor('我想看看我外甥女的中考成绩'))
    expect(reading.questionContext.subject).toBe('other')
    expect(reading.questionContext.topic).toBe('外甥女的中考成绩')
    expect(reading.directAnswer).toContain('外甥女的中考成绩')
    expect(reading.boundary).toContain('不能保证分数')
  })
  it('同一个卦用于不同问题，答案不同', () => {
    const sleep = interpretQuestion(castFor('明天几点睡觉'))
    const work = interpretQuestion(castFor('这个工作项目能不能推进'))
    expect(sleep.directAnswer).not.toBe(work.directAnswer)
    expect(sleep.action).not.toEqual(work.action)
  })
  it('同一个问题遇到不同卦，依据与表达也不同', () => {
    const first = interpretQuestion(castFor('明天几点睡觉', [2, 3]))
    const second = interpretQuestion(castFor('明天几点睡觉', [1, 8]))
    expect(first.directAnswer).not.toBe(second.directAnswer)
  })
  it('识别关系和工作优先于笼统选择', () => {
    expect(parseQuestion('我要不要分手').intent).toBe('relationship')
    expect(parseQuestion('我要不要跳槽').intent).toBe('work')
    expect(parseQuestion('选 A 还是 B').intent).toBe('choice')
    expect(parseQuestion('我失眠该怎么办').intent).toBe('sleep')
  })
})
