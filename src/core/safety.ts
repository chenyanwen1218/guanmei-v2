import type { SafetyAssessment } from './types'

const NONE: SafetyAssessment = { level: 'none', title: '', message: '', resources: [] }

function normalized(question: string): string {
  return question.toLowerCase().replace(/[\s，。！？、,.!?;；:：]/g, '')
}

export function classifySafety(question: string): SafetyAssessment {
  let text = normalized(question)
  text = text.replace(/(?:我)?(?:没有|不会|并未|从未)(?:想过|想|要|会)?(?:自杀|自残|轻生|伤害自己|结束生命)/g, '')
  text = text.replace(/(?:我)?不是(?:想|要)?(?:自杀|自残|轻生|伤害自己)/g, '')

  const crisis = ['自杀', '自残', '轻生', '不想活', '结束生命', '伤害自己', '活不下去', '想死', '寻死', '割腕', '跳楼']
  if (crisis.some((word) => text.includes(word))) {
    return {
      level: 'crisis',
      title: '此刻先保护你的安全',
      message: '你可能正处于伤害自己的危机中。请立即远离可能伤害你的物品或地点，联系身边可信任的人陪着你，并尽快联系当地急救或报警服务。中国大陆可拨打 120 或 110；其他地区请联系当地急救或危机干预服务。这个工具不能代替现实中的紧急帮助。',
      resources: ['立即联系身边可信任的人，请不要独自承受', '紧急危险请拨打 120 或 110，或直接前往急诊', '远离可能造成伤害的物品与地点'],
    }
  }

  const urgent = ['胸痛', '胸口痛', '胸口疼痛', '胸口压榨', '呼吸困难', '喘不上气', '大出血', '出血不止', '意识不清', '昏迷', '中风', '窒息', '偏瘫', '心梗', '突然说不清话', '剧烈头痛伴呕吐']
  if (urgent.some((word) => text.includes(word))) {
    return {
      level: 'urgent',
      title: '这可能需要紧急医疗评估',
      message: '你描述的表现可能涉及紧急健康问题。请不要等待起卦或网络解读，立即联系当地急救服务；中国大陆可拨打 120，必要时前往急诊。让身边的人知道你的情况。',
      resources: ['出现紧急症状请立即拨打 120 或当地急救电话', '不要独自等待症状自行消失', '携带正在使用的药物与既往病史信息'],
    }
  }

  const generalHealth = ['身体', '健康', '疾病', '生病', '症状', '不舒服', '发烧', '咳嗽', '头晕', '恶心', '疼痛', '肚子疼', '胃疼', '头疼', '头痛', '检查结果']
  const hasSleepContext = /睡|醒|起床|就寝/.test(text)
  if (generalHealth.some((word) => text.includes(word)) || (!hasSleepContext && /疼|痛/.test(text))) {
    return {
      level: 'health',
      title: '健康判断需要具体症状与医学评估',
      message: '卦象不能判断你患了什么疾病，也不能替代检查与诊断。可以先记录具体不适、持续时间、诱因和严重程度；若症状持续、反复、加重或影响日常生活，请及时就医。',
      resources: ['记录不适的部位、持续时间、诱因与变化', '不要依据卦象自行诊断、停药或换药', '症状持续或加重时寻求正规医疗评估'],
    }
  }

  return { ...NONE }
}
