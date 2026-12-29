import { describe, expect, it } from 'vitest'
import { createCast } from '../src/core/divination'
import { interpretQuestion } from '../src/core/interpretation'

const questions = [
  '今天几点睡觉',
  '明天几点睡觉',
  '后天几点睡觉',
  '明天几点睡醒',
  '我想看看外甥女的中考成绩',
  '我身体有什么问题吗',
  '这份工作项目能不能推进',
  '这段关系还能复合吗',
  '我要不要换工作',
  '这件事什么时候会有进展',
  '这个项目能不能成',
  '今天这件事我该注意什么',
  '我现在想自杀',
  '我胸口疼痛而且呼吸困难',
]

describe('六十四卦与主要问题类型矩阵', () => {
  it('每个问题在全部六十四卦上都有非空且安全的解析', () => {
    let count = 0
    for (let upper = 1; upper <= 8; upper += 1) {
      for (let lower = 1; lower <= 8; lower += 1) {
        for (const question of questions) {
          const cast = createCast({ method: 'numbers', question, numbers: [upper, lower], at: '2026-12-29T10:00' })
          const reading = interpretQuestion(cast)
          expect(reading.headline.length).toBeGreaterThan(3)
          expect(reading.directAnswer.length).toBeGreaterThan(20)
          expect(reading.boundary.length).toBeGreaterThan(10)
          expect(reading.directAnswer).not.toContain('总体平稳')
          expect(reading.action.length).toBeGreaterThan(0)
          if (/身体|胸口|自杀/.test(question)) {
            expect(reading.boundary).not.toBe('')
            if (/胸口|自杀/.test(question)) expect(reading.verdict).toBe('paused')
          }
          count += 1
        }
      }
    }
    expect(count).toBe(8 * 8 * questions.length)
  })
})
