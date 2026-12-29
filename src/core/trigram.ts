import type { Element, ElementRelation, Line, Trigram, TrigramId } from './types'

export const TRIGRAMS: readonly Trigram[] = [
  { id: 1, name: '乾', nature: '天', element: '金', lines: [1, 1, 1], theme: '主动与担当', imagery: ['天', '健行', '决断'] },
  { id: 2, name: '兑', nature: '泽', element: '金', lines: [1, 1, 0], theme: '沟通与和悦', imagery: ['泽', '交流', '喜悦'] },
  { id: 3, name: '离', nature: '火', element: '火', lines: [1, 0, 1], theme: '明辨与依附', imagery: ['火', '清晰', '辨别'] },
  { id: 4, name: '震', nature: '雷', element: '木', lines: [1, 0, 0], theme: '发动与变化', imagery: ['雷', '行动', '开始'] },
  { id: 5, name: '巽', nature: '风', element: '木', lines: [0, 1, 1], theme: '进入与渐进', imagery: ['风', '循序', '沟通'] },
  { id: 6, name: '坎', nature: '水', element: '水', lines: [0, 1, 0], theme: '险阻与审慎', imagery: ['水', '风险', '深入'] },
  { id: 7, name: '艮', nature: '山', element: '土', lines: [0, 0, 1], theme: '停止与界限', imagery: ['山', '静止', '边界'] },
  { id: 8, name: '坤', nature: '地', element: '土', lines: [0, 0, 0], theme: '承载与顺势', imagery: ['地', '支持', '包容'] },
]

export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
export const POSITIONS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const
export const GENERATES: Record<Element, Element> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
export const CONTROLS: Record<Element, Element> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

export function numberToTrigram(value: number): Trigram {
  assertPositiveInteger(value)
  const id = (value % 8 || 8) as TrigramId
  return TRIGRAMS[id - 1]
}

export function movingLineFromTotal(value: number): number {
  assertPositiveInteger(value)
  return value % 6 || 6
}

export function branchNumber(branch: string): number {
  const index = BRANCHES.indexOf(branch as (typeof BRANCHES)[number])
  if (index < 0) throw new RangeError(`未知地支：${branch}`)
  return index + 1
}

export function monthElement(branch: string): Element {
  if (['寅', '卯'].includes(branch)) return '木'
  if (['巳', '午'].includes(branch)) return '火'
  if (['申', '酉'].includes(branch)) return '金'
  if (['亥', '子'].includes(branch)) return '水'
  if (['辰', '戌', '丑', '未'].includes(branch)) return '土'
  throw new RangeError(`未知月支：${branch}`)
}

export function seasonalState(body: Element, month: Element): '旺' | '相' | '休' | '囚' | '死' {
  if (body === month) return '旺'
  if (GENERATES[month] === body) return '相'
  if (GENERATES[body] === month) return '休'
  if (CONTROLS[body] === month) return '囚'
  return '死'
}

export function elementRelation(from: Element, to: Element): ElementRelation {
  if (from === to) {
    return { kind: '比和', label: '体用比和', summary: '体与用同属一种五行，彼此同气。', favorable: true }
  }
  if (GENERATES[to] === from) {
    return { kind: '用生体', label: '用生体', summary: '外界与所问之事来生助主体，助力较显。', favorable: true }
  }
  if (GENERATES[from] === to) {
    return { kind: '体生用', label: '体生用', summary: '主体向外付出精力，事情可推进但需注意消耗。', favorable: false }
  }
  if (CONTROLS[from] === to) {
    return { kind: '体克用', label: '体克用', summary: '主体能对所问之事施加影响，主动处理较有力。', favorable: true }
  }
  return { kind: '用克体', label: '用克体', summary: '外界对主体形成制约，宜先减阻再推进。', favorable: false }
}

export function lineLabel(bit: Line, index: number): string {
  if (!Number.isInteger(index) || index < 0 || index > 5 || (bit !== 0 && bit !== 1)) {
    throw new RangeError('爻位或阴阳爻无效。')
  }
  const stem = bit === 1 ? '九' : '六'
  if (index === 0) return `初${stem}`
  if (index === 5) return `上${stem}`
  return `${stem}${['', '二', '三', '四', '五'][index]}`
}

export function trigramFromLines(lines: readonly Line[]): Trigram {
  const found = TRIGRAMS.find((trigram) => trigram.lines.join('') === lines.join(''))
  if (!found || lines.length !== 3) throw new RangeError('三爻无法组成八卦。')
  return found
}

export function assertPositiveInteger(value: number): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 999_999_999) {
    throw new RangeError('请输入 1 至 999999999 之间的整数。')
  }
}
