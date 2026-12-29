import strokeCounts from '../data/strokes.json' with { type: 'json' }
import { parseCivilDateTime } from './calendar'
import { getChangedHexagram, getHexagram, getNuclearHexagram } from './hexagrams'
import { elementRelation, monthElement, movingLineFromTotal, seasonalState } from './trigram'
import type { CalculationStep, Cast, CastInput, TrigramId } from './types'

const STROKES = strokeCounts as Record<string, number>

function assertPositive(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 999_999_999) {
    throw new RangeError(`${label}须为 1 至 999999999 之间的整数。`)
  }
}

function remainder(value: number, divisor: number): number {
  return value % divisor || divisor
}

function stableId(input: CastInput): string {
  const text = JSON.stringify(input)
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return `cast-${(hash >>> 0).toString(36)}`
}

function nextRandom(seed: number): () => number {
  let state = seed >>> 0
  if (state === 0) state = 0x6d2b79f5
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
}

function defaultSeed(): number {
  if (globalThis.crypto?.getRandomValues) {
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] || 1
  }
  return Math.floor(Math.random() * 0xffffffff) + 1
}

export function createCast(rawInput: CastInput): Cast {
  if (!rawInput || typeof rawInput !== 'object') throw new RangeError('缺少起卦输入。')
  const question = rawInput.question?.trim()
  if (!question) throw new RangeError('请先写下你所问的事情。')
  if (question.length > 200) throw new RangeError('问题请控制在 200 字以内。')
  const dayBoundary = rawInput.dayBoundary ?? 'zi-change'
  const input: CastInput = { ...rawInput, question, dayBoundary }
  const calendar = parseCivilDateTime(input.at, dayBoundary)
  let upperNumber = 0
  let lowerNumber = 0
  let movingNumber = 0
  let steps: CalculationStep[] = []

  if (input.method === 'time') {
    upperNumber = calendar.yearNumber + calendar.monthNumber + calendar.dayNumber
    lowerNumber = upperNumber + calendar.hourNumber
    movingNumber = lowerNumber
    steps = [
      {
        label: '上卦取数',
        formula: `年支 ${calendar.yearBranch}(${calendar.yearNumber}) + 月 ${calendar.monthNumber} + 日 ${calendar.dayNumber}`,
        result: `${upperNumber}`,
        note: calendar.lunarDate.includes('闰') ? '闰月按本月数计算，这是本版公开约定。' : '年月日数相加后，以先天卦数取余。',
      },
      {
        label: '下卦取数',
        formula: `${upperNumber} + 时支 ${calendar.hourBranch}(${calendar.hourNumber})`,
        result: `${lowerNumber}`,
        note: dayBoundary === 'zi-change' && Number(calendar.solarDate.slice(11, 13)) >= 23
          ? '23 点后按次日农历日数计算，时支仍取子时。'
          : '时支按北京时间十二时辰取值。',
      },
      {
        label: '动爻取数',
        formula: `总数 ${movingNumber} ÷ 6 取余`,
        result: `第 ${movingLineFromTotal(movingNumber)} 爻动`,
        note: '余数为六时取上爻单独变化，并非六爻皆动。',
      },
    ]
  } else if (input.method === 'numbers') {
    if (!Array.isArray(input.numbers) || input.numbers.length !== 2) throw new RangeError('请填写两个正整数。')
    const [first, second] = input.numbers
    assertPositive(first, '第一个数')
    assertPositive(second, '第二个数')
    upperNumber = first
    lowerNumber = second
    movingNumber = first + second
    steps = [
      { label: '上卦取数', formula: `第一数 ${first} ÷ 8 取余`, result: `${remainder(first, 8)}`, note: '余八按坤八，先天数乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。' },
      { label: '下卦取数', formula: `第二数 ${second} ÷ 8 取余`, result: `${remainder(second, 8)}`, note: '两个数分别定上下卦，这是本版公开约定。' },
      { label: '动爻取数', formula: `(${first} + ${second}) = ${movingNumber}，再 ÷ 6 取余`, result: `第 ${movingLineFromTotal(movingNumber)} 爻动`, note: '余数为六时取上爻单独变化。' },
    ]
  } else if (input.method === 'characters') {
    const characters = input.characters?.replace(/\s/g, '') ?? ''
    const list = Array.from(characters)
    if (list.length < 2 || list.length > 64) throw new RangeError('请输入 2 至 64 个汉字。')
    const missing = list.filter((character) => !STROKES[character])
    if (missing.length) throw new RangeError(`暂未收录「${[...new Set(missing)].join('、')}」的笔画，请改用两数起卦。`)
    const detail = list.map((character) => `${character}(${STROKES[character]}画)`).join('、')
    const midpoint = Math.floor(list.length / 2)
    upperNumber = list.slice(0, midpoint).reduce((sum, character) => sum + STROKES[character], 0)
    lowerNumber = list.slice(midpoint).reduce((sum, character) => sum + STROKES[character], 0)
    movingNumber = upperNumber + lowerNumber
    steps = [
      { label: '笔画清点', formula: detail, result: `共 ${movingNumber} 画`, note: '笔画数据来自 Make Me a Hanzi 字符图形资料，不使用字符编码冒充笔画。' },
      { label: '上下卦取数', formula: `前半 ${upperNumber} 画为上，后半 ${lowerNumber} 画为下`, result: `${remainder(upperNumber, 8)} / ${remainder(lowerNumber, 8)}`, note: '字数为奇数时，前半取整数部分，其余字归后半。' },
      { label: '动爻取数', formula: `总笔画 ${movingNumber} ÷ 6 取余`, result: `第 ${movingLineFromTotal(movingNumber)} 爻动`, note: '汉字取数与字数分法属于本版公开约定。' },
    ]
  } else if (input.method === 'random') {
    const seed = input.seed ?? defaultSeed()
    if (!Number.isSafeInteger(seed) || seed < 1 || seed > 0xffffffff) throw new RangeError('随机种子须为 1 至 4294967295 的整数。')
    input.seed = seed
    const random = nextRandom(seed)
    upperNumber = random() % 999 + 1
    lowerNumber = random() % 999 + 1
    movingNumber = upperNumber + lowerNumber
    steps = [
      { label: '随机种子', formula: `seed = ${seed}`, result: '本次起卦可复现', note: '种子只用于本次计算与本地卦记，不发送到外部服务。' },
      { label: '上下卦取数', formula: `第一随机数 ${upperNumber}，第二随机数 ${lowerNumber}`, result: `${remainder(upperNumber, 8)} / ${remainder(lowerNumber, 8)}`, note: '使用固定伪随机序列，同一种子与输入得到同一卦。' },
      { label: '动爻取数', formula: `(${upperNumber} + ${lowerNumber}) ÷ 6 取余`, result: `第 ${movingLineFromTotal(movingNumber)} 爻动`, note: '随机起卦是现代工具方式，不冒充古法时间起卦。' },
    ]
  } else {
    throw new RangeError('不支持的起卦方式。')
  }

  assertPositive(upperNumber, '上卦取数')
  assertPositive(lowerNumber, '下卦取数')
  const upperRemainder = remainder(upperNumber, 8)
  const lowerRemainder = remainder(lowerNumber, 8)
  const movingRemainder = remainder(movingNumber, 6)
  const original = getHexagram(upperRemainder as TrigramId, lowerRemainder as TrigramId)
  const movingLine = movingLineFromTotal(movingNumber)
  const movingInLower = movingLine <= 3
  const bodySide = movingInLower ? 'upper' : 'lower'
  const useSide = movingInLower ? 'lower' : 'upper'
  const body = original[bodySide]
  const use = original[useSide]
  const currentMonthElement = monthElement(calendar.monthBranch)

  return {
    id: stableId(input),
    createdAt: new Date().toISOString(),
    question,
    input,
    calendar,
    calculation: { upperNumber, lowerNumber, movingNumber, upperRemainder, lowerRemainder, movingRemainder, steps },
    original,
    nuclear: getNuclearHexagram(original),
    changed: getChangedHexagram(original, movingLine),
    movingLine,
    bodySide,
    useSide,
    body,
    use,
    relation: elementRelation(body.element, use.element),
    monthElement: currentMonthElement,
    seasonalState: seasonalState(body.element, currentMonthElement),
  }
}
