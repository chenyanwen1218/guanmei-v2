import { classifySafety } from './safety'
import type { Intent, QuestionContext, TargetTime } from './types'

const INTENT_LABELS: Record<Intent, string> = {
  sleep: '入睡与睡眠安排',
  wake: '醒来与起床时间',
  academic: '考试与学业',
  health: '身体健康',
  work: '工作与事务',
  relationship: '感情与人际关系',
  choice: '选择与决定',
  time: '时间与进展',
  outcome: '事情结果',
  general: '日常所问',
}

function detectTarget(question: string): { target: TargetTime; label: string } {
  if (/后天|后晚|后日/.test(question)) return { target: 'dayAfter', label: '后天' }
  if (/明天|明晚|明日|明早|明晨/.test(question)) return { target: 'tomorrow', label: '明天' }
  if (/今天|今晚|今日|今早|今晨/.test(question)) return { target: 'today', label: '今天' }
  if (/下周|下星期/.test(question)) return { target: 'future', label: '下周' }
  if (/本周|这周|这个星期|本星期/.test(question)) return { target: 'week', label: '本周' }
  if (/将来|未来|以后|后续/.test(question)) return { target: 'future', label: '后续' }
  return { target: 'none', label: '本次' }
}

function detectSubject(question: string): 'self' | 'other' | 'unknown' {
  if (/外甥女|外甥|侄子|侄女|孩子|女儿|儿子|对方|别人|家人|父母|妈妈|爸爸|朋友/.test(question)) return 'other'
  if (/他|她/.test(question) && !/其他|他们的问题.*我/.test(question)) return 'other'
  if (/我|本人|自己/.test(question)) return 'self'
  return 'unknown'
}

function academicStage(question: string): string | undefined {
  if (/中考/.test(question)) return '中考'
  if (/高考/.test(question)) return '高考'
  if (/考研|研究生考试/.test(question)) return '考研'
  if (/考公|公务员考试/.test(question)) return '考公'
  if (/期末/.test(question)) return '期末考试'
  if (/录取|录取结果/.test(question)) return '录取'
  if (/成绩|分数|排名/.test(question)) return '成绩'
  if (/考试/.test(question)) return '考试'
  if (/学业|学习/.test(question)) return '学业'
  return undefined
}

function detectIntent(question: string): Intent {
  const safety = classifySafety(question)
  if (/睡醒|几点醒|什么时候醒|醒来|几点起床|起床时间|什么时候起床|睡到几点/.test(question)) return 'wake'
  if (/睡觉|几点睡|什么时候睡|入睡|睡眠|睡着|早睡|晚睡|就寝|失眠/.test(question) && safety.level !== 'health') return 'sleep'
  if (safety.level === 'health' || safety.level === 'urgent' || safety.level === 'crisis') return 'health'
  if (/中考|高考|考试|成绩|录取|分数|学业|学习|升学|考研|考公|期末|排名|考上/.test(question)) return 'academic'
  if (/感情|恋爱|复合|结婚|分手|婚姻|喜欢的人|他喜欢我|她喜欢我|关系|朋友|矛盾|吵架|暧昧|对象/.test(question)) return 'relationship'
  if (/工作|升职|加薪|跳槽|面试|offer|项目|客户|合作|老板|公司|事业|生意|创业|上班|辞职|求职|入职/i.test(question)) return 'work'
  if (/要不要|该不该|去不去|买不买|选哪个|选择|还是|是否|哪个好|纠结|决定/.test(question)) return 'choice'
  if (/什么时候|何时|多久|几点|时间|哪天|哪一天/.test(question)) return 'time'
  if (/能不能|会不会|能否|行不行|成不成|有戏|结果|顺利|成功|失败|可以吗/.test(question)) return 'outcome'
  return 'general'
}

function cleanTopic(question: string): string {
  const cleaned = question
    .replace(/请问|我想问问|我想问|帮我看看|帮我算算|看看|一下|吗|呢|呀|啊|吧/g, '')
    .replace(/[？?！!。.\s]/g, '')
    .trim()
  return cleaned.slice(0, 28) || '所问之事'
}

function detectTopic(question: string, intent: Intent, subject: 'self' | 'other' | 'unknown'): string {
  const person = question.match(/外甥女|外甥|侄子|侄女|孩子|女儿|儿子|妈妈|爸爸|朋友|家人/)?.[0]
  if (intent === 'wake') return '醒来与起床时间'
  if (intent === 'sleep') return '入睡安排'
  if (intent === 'academic') {
    const stage = academicStage(question) ?? '学业'
    const detail = question.match(/成绩|分数|排名|录取/)?.[0]
    const topic = detail && detail !== stage ? `${stage}${detail}` : stage
    return person ? `${person}的${topic}` : `自己的${topic}`
  }
  if (intent === 'health') return subject === 'self' ? '自己的身体状况' : '所问的健康状况'
  if (intent === 'relationship') {
    if (/复合/.test(question)) return '这段关系能否复合'
    if (/分手|离婚/.test(question)) return '这段关系的变化'
    if (/喜欢/.test(question)) return '彼此的好感与回应'
    return '这段关系'
  }
  if (intent === 'work') {
    const workTopic = question.match(/工作|升职|加薪|跳槽|面试|项目|客户|合作|生意|创业|求职|辞职/)?.[0]
    return workTopic ? `${workTopic}这件事` : '这件工作事项'
  }
  if (intent === 'choice') return cleanTopic(question).replace(/要不要|该不该|是否|还是/g, ' ').replace(/\s+/g, ' ').trim() || '这个选择'
  if (intent === 'time') return cleanTopic(question).replace(/什么时候|何时|多久|几点|哪天|哪一天/g, '').trim() || '这件事的进展时间'
  return cleanTopic(question)
}

function detectAction(intent: Intent): string {
  const actions: Record<Intent, string> = {
    sleep: '安排入睡',
    wake: '安排醒来与起床',
    academic: '应对考试或学习',
    health: '照护身体并获取医学判断',
    work: '处理工作事项',
    relationship: '处理关系与沟通',
    choice: '作出选择',
    time: '判断进展阶段',
    outcome: '判断事情进展',
    general: '理解当前所问之事',
  }
  return actions[intent]
}

export function parseQuestion(rawQuestion: string): QuestionContext {
  const question = rawQuestion.trim()
  if (!question) throw new RangeError('请先写下你所问的事情。')
  if (question.length > 200) throw new RangeError('问题请控制在 200 字以内。')
  const intent = detectIntent(question)
  const target = detectTarget(question)
  const subject = detectSubject(question)
  const keywordPattern = /外甥女|外甥|中考|高考|成绩|录取|考试|学业|睡觉|睡醒|起床|身体|健康|工作|项目|合作|感情|复合|分手|选择|明天|今天|后天|本周|下周/g
  const keywords = [...new Set(question.match(keywordPattern) ?? [])]
  return {
    intent,
    intentLabel: INTENT_LABELS[intent],
    topic: detectTopic(question, intent, subject),
    subject,
    target: target.target,
    targetLabel: target.label,
    action: detectAction(intent),
    keywords,
    academicStage: intent === 'academic' ? academicStage(question) : undefined,
    safety: classifySafety(question),
  }
}
