import { describe, expect, it } from 'vitest'
import { createCast } from '../src/core/divination'
import { answerFollowUp } from '../src/core/follow-up'
import { interpretQuestion } from '../src/core/interpretation'
import type { ReadingRecord } from '../src/core/types'

function recordFor(question: string): ReadingRecord {
  const cast = createCast({ method: 'numbers', question, numbers: [2, 3], at: '2026-12-29T10:00' })
  return {
    id: 'follow-up-test',
    version: 2,
    createdAt: '2026-12-29T02:00:00.000Z',
    cast,
    interpretation: interpretQuestion(cast),
    note: '',
    bookmarked: false,
    followUps: [],
  }
}

describe('追问沿用原卦', () => {
  it('依据追问引用原问题与原卦', () => {
    const record = recordFor('明天几点睡觉')
    const answer = answerFollowUp(record, '这个结论为什么这样判断？')
    expect(answer).toContain('明天几点睡觉')
    expect(answer).toContain(record.cast.original.fullName)
    expect(answer).toContain('没有重新起卦')
  })
  it('行动追问返回原有具体行动', () => {
    const record = recordFor('明天几点睡醒')
    const answer = answerFollowUp(record, '我明天具体该怎么做？')
    expect(answer).toContain('明天按最早')
    expect(answer).toContain(record.cast.original.fullName)
  })
  it('体用和动爻追问读取原有数据', () => {
    const record = recordFor('这个项目能不能推进')
    expect(answerFollowUp(record, '体用是什么？')).toContain(record.cast.relation.label)
    expect(answerFollowUp(record, '动爻是哪一爻？')).toContain(record.cast.original.text.lines[record.cast.movingLine - 1].label)
  })
  it('健康追问保持医学边界', () => {
    const record = recordFor('我身体有什么问题吗')
    const answer = answerFollowUp(record, '我是不是得了什么病？')
    expect(answer).toContain('不能诊断疾病')
  })
})
