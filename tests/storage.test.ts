import { beforeEach, describe, expect, it } from 'vitest'
import { createCast } from '../src/core/divination'
import { interpretQuestion } from '../src/core/interpretation'
import { STORAGE_KEYS, clearDraft, createRecordId, exportRecords, importRecords, loadDraft, loadHistory, saveDraft, saveHistory, validateReadingRecord } from '../src/core/storage'
import type { ReadingRecord } from '../src/core/types'

class MemoryStorage implements Storage {
  private values = new Map<string, string>()
  fail = false
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { if (this.fail) throw new Error('quota'); this.values.set(key, value) }
}

let mock: MemoryStorage
beforeEach(() => {
  mock = new MemoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true })
})

function makeRecord(question = '明天几点睡觉'): ReadingRecord {
  const cast = createCast({ method: 'numbers', question, numbers: [2, 3], at: '2026-12-29T10:00' })
  return { id: 'reading-1', version: 2, createdAt: '2026-12-29T02:00:00.000Z', cast, interpretation: interpretQuestion(cast), note: '', bookmarked: false, followUps: [] }
}

describe('独立本地存储', () => {
  it('使用独立键并真实保存', () => {
    const record = makeRecord()
    expect(saveHistory([record])).toEqual({ ok: true })
    expect(STORAGE_KEYS.history).toBe('guanxiang-v2:history')
    expect(loadHistory().records).toHaveLength(1)
    expect(mock.getItem('guanmei:history')).toBeNull()
  })
  it('保存失败不假成功', () => {
    mock.fail = true
    const result = saveHistory([makeRecord()])
    expect(result.ok).toBe(false)
    expect(mock.getItem(STORAGE_KEYS.history)).toBeNull()
  })
  it('损坏历史不被自动覆盖', () => {
    mock.setItem(STORAGE_KEYS.history, '{broken')
    expect(loadHistory().error).toBeTruthy()
    expect(mock.getItem(STORAGE_KEYS.history)).toBe('{broken')
  })
  it('草稿可保存与清除', () => {
    expect(saveDraft('我的问题')).toBe(true)
    expect(loadDraft()).toBe('我的问题')
    expect(clearDraft()).toBe(true)
    expect(loadDraft()).toBe('')
  })
  it('导出导入并合并相同记录', () => {
    const record = makeRecord()
    const text = exportRecords([record, record])
    const result = importRecords(text)
    expect(result.error).toBeNull()
    expect(result.records).toHaveLength(1)
  })
  it('同编号不同内容整批拒绝', () => {
    const first = makeRecord()
    const second = { ...makeRecord('另一个问题'), id: first.id }
    const result = importRecords(exportRecords([first, second]))
    expect(result.error).toContain('冲突')
    expect(result.records).toEqual([])
  })
  it('拒绝原型污染和非法记录', () => {
    const polluted = JSON.parse('{"__proto__":{"admin":true}}')
    expect(validateReadingRecord(polluted)).toBe(false)
    expect(importRecords('{"format":"guanxiang-records","version":2,"records":[{}]}').error).toBeTruthy()
  })
  it('生成非空记录编号', () => {
    expect(createRecordId()).toBeTruthy()
  })
})
