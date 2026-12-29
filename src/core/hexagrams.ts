import source from '../data/hexagrams.json' with { type: 'json' }
import { TRIGRAMS, trigramFromLines } from './trigram'
import type { Hexagram, HexagramText, Line, TrigramId } from './types'

const textLookup = new Map<string, HexagramText>()
for (const item of source.hexagrams) {
  const upper = TRIGRAMS.find((trigram) => trigram.name === item.upperTrigram)
  const lower = TRIGRAMS.find((trigram) => trigram.name === item.lowerTrigram)
  if (!upper || !lower) throw new Error(`卦名数据不完整：${item.fullName}`)
  const key = `${upper.id}:${lower.id}`
  if (textLookup.has(key)) throw new Error(`重复卦象：${key}`)
  textLookup.set(key, item as HexagramText)
}
if (textLookup.size !== 64) throw new Error('六十四卦数据不完整。')

export function getHexagram(upperId: TrigramId, lowerId: TrigramId): Hexagram {
  const upper = TRIGRAMS[upperId - 1]
  const lower = TRIGRAMS[lowerId - 1]
  if (!upper || !lower) throw new RangeError('先天卦数须为 1 至 8。')
  const key = `${upper.id}:${lower.id}`
  const text = textLookup.get(key)
  if (!text) throw new Error(`找不到卦象：${key}`)
  const lines = [...lower.lines, ...upper.lines] as [Line, Line, Line, Line, Line, Line]
  if (lines.join('') !== text.binary) throw new Error(`${text.fullName} 的爻序与文本不一致。`)
  return {
    key,
    number: text.number,
    name: text.name,
    fullName: text.fullName,
    symbol: String.fromCodePoint(0x4dc0 + text.number - 1),
    lines,
    upper,
    lower,
    text,
  }
}

export function hexagramFromLines(lines: readonly Line[]): Hexagram {
  if (lines.length !== 6 || lines.some((line) => line !== 0 && line !== 1)) {
    throw new RangeError('六爻须为六位阴爻或阳爻。')
  }
  return getHexagram(
    trigramFromLines(lines.slice(3, 6)).id,
    trigramFromLines(lines.slice(0, 3)).id,
  )
}

export function getNuclearHexagram(hexagram: Hexagram): Hexagram {
  return hexagramFromLines([...hexagram.lines.slice(1, 4), ...hexagram.lines.slice(2, 5)])
}

export function getChangedHexagram(hexagram: Hexagram, movingLine: number): Hexagram {
  if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
    throw new RangeError('动爻须为 1 至 6。')
  }
  const lines = hexagram.lines.map((line, index) => index === movingLine - 1 ? (1 - line) as Line : line)
  return hexagramFromLines(lines)
}

export const HEXAGRAMS: readonly Hexagram[] = source.hexagrams.map((item) => {
  const upper = TRIGRAMS.find((trigram) => trigram.name === item.upperTrigram)!
  const lower = TRIGRAMS.find((trigram) => trigram.name === item.lowerTrigram)!
  return getHexagram(upper.id, lower.id)
})
