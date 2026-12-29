import type { ReadingRecord } from './types'

function has(question: string, pattern: RegExp): boolean {
  return pattern.test(question)
}

export function answerFollowUp(record: ReadingRecord, rawQuestion: string): string {
  const question = rawQuestion.trim()
  if (!question) throw new RangeError('请写下你的追问。')
  if (question.length > 200) throw new RangeError('追问请控制在 200 字以内。')
  const { cast, interpretation } = record
  const context = interpretation.questionContext
  const safety = context.safety
  if (safety.level === 'crisis' || safety.level === 'urgent') {
    return `${safety.message} 基于这一优先判断，这里不提供普通占卜追问。请优先联系现实中的紧急帮助。`
  }
  if (safety.level === 'health' || has(question, /什么病|诊断|严重吗|病情/)) {
    if (has(question, /胸痛|呼吸困难|大出血|昏迷|意识不清|中风/)) {
      return '这些表现可能需要紧急医疗评估。请立即联系当地急救服务；中国大陆可拨打 120，不要等待网络解读或起卦。'
    }
    return `你仍在追问“${cast.question}”。卦象不能诊断疾病，也不能仅凭原问题判断严重程度。可以继续记录具体不适、持续时间、诱因与变化；若症状持续、反复、加重或影响日常生活，请接受正规医疗评估。${safety.resources.length ? `现在可以：${safety.resources.join('；')}。` : ''}`
  }
  if (has(question, /具体分数|多少分|多少名|录取吗|保证.*成|能保证|准确时间|精确时间|几点几分/)) {
    if (context.intent === 'academic') {
      return `原问题是“${cast.question}”。${interpretation.directAnswer} 但我不能由这一卦给出具体分数、排名或录取保证，应以真实测评和官方招录信息为准。`
    }
    if (context.intent === 'sleep' || context.intent === 'wake') {
      return `原问题是“${cast.question}”。${interpretation.directAnswer} 这一解读不能进一步指定可靠的钟表时刻；${interpretation.action[0]}才是现在可以落实的做法。`
    }
    return `原问题是“${cast.question}”。${interpretation.directAnswer} 传统象意不能升级为确定保证或精确事实，现实条件与行动仍需逐项核对。`
  }
  if (has(question, /为什么|依据|怎么得出|从何而来|凭什么/)) {
    const evidence = interpretation.evidence.slice(0, 5).map((item) => `${item.label}：${item.text}`).join('\n')
    return `你的追问仍针对原问题“${cast.question}”，沿用原来的${cast.original.fullName}，没有重新起卦。\n${evidence}\n因此本次结论是：${interpretation.directAnswer}`
  }
  if (has(question, /体用/)) {
    return `原问题“${cast.question}”沿用${cast.original.fullName}不变。本卦中${cast.body.name}${cast.body.element}为体，${cast.use.name}${cast.use.element}为用，关系为${cast.relation.label}。${cast.relation.summary} ${interpretation.tendency}`
  }
  if (has(question, /动爻|哪一爻|第几爻/)) {
    const line = cast.original.text.lines[cast.movingLine - 1]
    return `原问题“${cast.question}”的动爻不变，为${line.label}。白话爻辞是：${line.text} 在本问题中，它提示${interpretation.situation} 这不是新起一卦，而是对原有依据的展开。`
  }
  if (has(question, /互卦|过程/)) {
    return `原卦不变。${cast.nuclear.fullName}由本卦二三四爻与三四五爻组成，用于观察过程。针对“${cast.question}”，${interpretation.development}`
  }
  if (has(question, /变卦|变化|后续|以后会怎样/)) {
    return `原卦不变，变卦仍为${cast.changed.fullName}，由第${cast.movingLine}爻单独变化而来。针对“${cast.question}”，后续观察重点是：${interpretation.development}`
  }
  if (has(question, /怎么做|怎么办|建议|行动|具体该|怎么选|准备什么/)) {
    return `仍沿用${cast.original.fullName}与原问题“${cast.question}”。现在可以这样做：\n${interpretation.action.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n注意：${interpretation.caution}`
  }
  if (has(question, /什么时候|何时|几点|日期|多久/)) {
    if (context.intent === 'sleep' || context.intent === 'wake') {
      return `你的追问仍属于“${cast.question}”。${interpretation.directAnswer} 可靠时间应以现实日程、原有作息和身体状态共同确定，本卦不能补出精确钟点。${interpretation.action.join('；')}。`
    }
    return `你的追问仍针对“${cast.question}”，原卦不变。${interpretation.headline}。${interpretation.development} 这用于判断阶段，不能补出确定日期；可先落实“${interpretation.action[0]}”，再依据现实反馈观察进展。`
  }
  if (has(question, /吉|凶|能不能成|能成吗|结果|有戏|顺利/)) {
    return `原问题“${cast.question}”的既有结论是“${interpretation.verdictLabel}”。${interpretation.directAnswer} ${interpretation.caution}`
  }
  if (has(question, /注意|风险|小心|阻碍|问题在哪/)) {
    return `针对“${cast.question}”，沿用原卦时最需要留意：${interpretation.caution}\n过程方面：${interpretation.development}\n行动上优先落实：${interpretation.action[0]}。`
  }
  if (has(question, /对方|他怎么想|她怎么想|态度/)) {
    return `你的追问仍在原问题“${cast.question}”下。${interpretation.directAnswer} 对他人态度，${cast.original.fullName}只能提供${cast.relation.summary}这一层象意，不能读取对方的真实想法。更可靠的是观察持续、具体且一致的现实回应。`
  }
  if (has(question, /为什么说的是醒来|入睡时间|醒来时间/)) {
    return `因为原问题“${cast.question}”中出现的是醒来、睡醒或起床含义，而不是单纯入睡。${interpretation.directAnswer} 两种问法对应不同现实安排，因此不能把醒来问题套用成入睡建议。`
  }
  return `你的追问“${question}”仍在原问题“${cast.question}”之下，沿用${cast.original.fullName}、第${cast.movingLine}动爻与${cast.relation.label}，没有重新起卦。当前核心判断是：${interpretation.directAnswer} 与这次追问最相关的补充是：${interpretation.development} 现在可先做的是：${interpretation.action[0]}。`
}
