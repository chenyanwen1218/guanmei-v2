import { createCast } from '../src/core/divination'
import { interpretQuestion } from '../src/core/interpretation'

const examples = [
  { question: '观梅占', at: '2025-01-16T16:00', original: '泽火革', nuclear: '天风姤', changed: '泽山咸', movingLine: 1 },
  { question: '牡丹占', at: '2025-04-13T06:00', original: '天风姤', nuclear: '乾为天', changed: '火风鼎', movingLine: 5 },
]
for (const example of examples) {
  const cast = createCast({ method: 'time', question: example.question, at: example.at, dayBoundary: 'natural-day' })
  if (cast.original.fullName !== example.original || cast.nuclear.fullName !== example.nuclear || cast.changed.fullName !== example.changed || cast.movingLine !== example.movingLine) {
    throw new Error(`${example.question} 验算失败`)
  }
  const reading = interpretQuestion(cast)
  if (!reading.directAnswer) throw new Error(`${example.question} 缺少直接解析`)
  console.log(`${example.question}：${cast.original.fullName} → ${cast.changed.fullName}，第${cast.movingLine}动爻，验算通过`)
}
