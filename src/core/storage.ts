import type { ReadingRecord } from './types'

export const STORAGE_KEYS = {
  history: 'guanxiang-v2:history',
  draft: 'guanxiang-v2:draft',
} as const

const MAX_STORAGE_BYTES = 4_500_000
const MAX_IMPORT_BYTES = 5_000_000

function storage(): Storage {
  if (!globalThis.localStorage) throw new Error('当前浏览器无法使用本地存储。')
  return globalThis.localStorage
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function cleanPrototype(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(cleanPrototype)
  if (!isObject(value)) return true
  for (const [key, child] of Object.entries(value)) {
    if (key === '__proto__' || key === 'prototype' || key === 'constructor') return false
    if (!cleanPrototype(child)) return false
  }
  return true
}

function validHexagram(value: unknown): boolean {
  if (!isObject(value)) return false
  return typeof value.key === 'string'
    && typeof value.number === 'number' && Number.isInteger(value.number) && value.number >= 1 && value.number <= 64
    && typeof value.fullName === 'string' && typeof value.name === 'string' && typeof value.symbol === 'string'
    && Array.isArray(value.lines) && value.lines.length === 6 && value.lines.every((line) => line === 0 || line === 1)
    && isObject(value.upper) && isObject(value.lower) && isObject(value.text)
    && typeof value.text.judgment === 'string' && Array.isArray(value.text.lines) && value.text.lines.length === 6
}

function validStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function validateReadingRecord(value: unknown): value is ReadingRecord {
  if (!isObject(value) || !cleanPrototype(value)) return false
  if (typeof value.id !== 'string' || !value.id || value.id.length > 200 || value.version !== 2) return false
  if (typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))) return false
  if (typeof value.note !== 'string' || value.note.length > 10_000 || typeof value.bookmarked !== 'boolean') return false
  if (!isObject(value.cast) || !isObject(value.interpretation)) return false
  const cast = value.cast
  if (cast.id !== value.id && typeof cast.id !== 'string') return false
  if (typeof cast.question !== 'string' || !cast.question.trim() || cast.question.length > 200) return false
  if (!isObject(cast.input) || cast.input.question !== cast.question || typeof cast.input.at !== 'string') return false
  if (!Number.isInteger(cast.movingLine) || Number(cast.movingLine) < 1 || Number(cast.movingLine) > 6) return false
  if (!['upper', 'lower'].includes(String(cast.bodySide)) || !['upper', 'lower'].includes(String(cast.useSide))) return false
  if (!validHexagram(cast.original) || !validHexagram(cast.nuclear) || !validHexagram(cast.changed)) return false
  if (!isObject(cast.body) || !isObject(cast.use) || !isObject(cast.relation) || !isObject(cast.calculation)) return false
  if (!['木', '火', '土', '金', '水'].includes(String(cast.monthElement)) || !['旺', '相', '休', '囚', '死'].includes(String(cast.seasonalState))) return false
  if (!Array.isArray(cast.calculation.steps) || !cast.calculation.steps.every((step) => isObject(step) && typeof step.label === 'string' && typeof step.formula === 'string' && typeof step.result === 'string' && typeof step.note === 'string')) return false
  const interpretation = value.interpretation
  for (const key of ['verdict', 'verdictLabel', 'headline', 'directAnswer', 'tendency', 'situation', 'development', 'caution', 'boundary']) {
    if (typeof interpretation[key] !== 'string') return false
  }
  if (!validStringArray(interpretation.action) || !validStringArray(interpretation.followUps)) return false
  if (!isObject(interpretation.questionContext) || !isObject(interpretation.questionContext.safety)) return false
  if (!Array.isArray(interpretation.evidence) || !interpretation.evidence.every((item) => isObject(item) && typeof item.label === 'string' && typeof item.text === 'string' && ['classical', 'convention', 'modern'].includes(String(item.source)))) return false
  if (!Array.isArray(value.followUps) || value.followUps.length > 200) return false
  return value.followUps.every((item) => isObject(item) && typeof item.id === 'string' && typeof item.question === 'string' && typeof item.answer === 'string' && typeof item.createdAt === 'string')
}

export function loadHistory(): { records: ReadingRecord[]; error: string | null } {
  try {
    const raw = storage().getItem(STORAGE_KEYS.history)
    if (!raw) return { records: [], error: null }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(validateReadingRecord)) {
      return { records: [], error: '本地卦记格式异常。原数据未被覆盖，请先备份浏览器存储后再处理。' }
    }
    return { records: parsed, error: null }
  } catch (error) {
    return { records: [], error: error instanceof Error ? `无法读取本地卦记：${error.message}` : '无法读取本地卦记。' }
  }
}

export function saveHistory(records: ReadingRecord[]): { ok: true } | { ok: false; error: string } {
  try {
    if (!records.every(validateReadingRecord)) return { ok: false, error: '卦记结构异常，未写入本地存储。' }
    const raw = JSON.stringify(records)
    if (new TextEncoder().encode(raw).length > MAX_STORAGE_BYTES) {
      return { ok: false, error: '本地卦记容量接近上限。请先导出备份，未自动删除任何记录。' }
    }
    storage().setItem(STORAGE_KEYS.history, raw)
    if (storage().getItem(STORAGE_KEYS.history) !== raw) return { ok: false, error: '浏览器未确认写入，卦记尚未保存。' }
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? `保存失败：${error.message}` : '保存失败，浏览器未允许本地写入。' }
  }
}

export function loadDraft(): string {
  try {
    const value = storage().getItem(STORAGE_KEYS.draft)
    return typeof value === 'string' ? value.slice(0, 500) : ''
  } catch {
    return ''
  }
}

export function saveDraft(question: string): boolean {
  try {
    storage().setItem(STORAGE_KEYS.draft, question.slice(0, 500))
    return true
  } catch {
    return false
  }
}

export function clearDraft(): boolean {
  try {
    storage().removeItem(STORAGE_KEYS.draft)
    return true
  } catch {
    return false
  }
}

export function createRecordId(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `reading-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function exportRecords(records: ReadingRecord[]): string {
  return JSON.stringify({ format: 'guanxiang-records', version: 2, exportedAt: new Date().toISOString(), records }, null, 2)
}

export function importRecords(text: string): { records: ReadingRecord[]; error: string | null } {
  try {
    if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) return { records: [], error: '导入文件超过 5MB，未读取。' }
    const parsed: unknown = JSON.parse(text)
    if (!isObject(parsed) || parsed.format !== 'guanxiang-records' || parsed.version !== 2 || !Array.isArray(parsed.records)) {
      return { records: [], error: '这不是观象 v2 的卦记导出文件。' }
    }
    if (!parsed.records.every(validateReadingRecord)) return { records: [], error: '文件中存在结构异常或不受支持的卦记，未导入任何记录。' }
    const byId = new Map<string, ReadingRecord>()
    for (const record of parsed.records) {
      const existing = byId.get(record.id)
      if (existing && JSON.stringify(existing) !== JSON.stringify(record)) {
        return { records: [], error: `编号 ${record.id} 存在内容冲突，未导入任何记录。` }
      }
      byId.set(record.id, record)
    }
    return { records: [...byId.values()], error: null }
  } catch (error) {
    return { records: [], error: error instanceof Error ? `导入失败：${error.message}` : '导入失败，文件不是有效 JSON。' }
  }
}
