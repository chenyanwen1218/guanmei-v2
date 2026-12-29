import { parseQuestion } from './question'
import type { Cast, EvidenceItem, Interpretation, InterpretationOptions, QuestionContext, Verdict } from './types'

interface Frame {
  positive: boolean
  verdict: Verdict
  verdictLabel: string
  phase: string
  relationPhrase: string
  seasonalPhrase: string
  situation: string
  development: string
  tendency: string
}

function frameFor(cast: Cast): Frame {
  const seasonalStrong = cast.seasonalState === '旺' || cast.seasonalState === '相'
  const seasonalWeak = cast.seasonalState === '囚' || cast.seasonalState === '死'
  let verdict: Verdict
  if (cast.relation.kind === '比和' || cast.relation.kind === '用生体' || cast.relation.kind === '体克用') {
    verdict = seasonalWeak ? 'mixed' : 'favorable'
  } else if (cast.relation.kind === '用克体') {
    verdict = seasonalStrong ? 'mixed' : 'cautious'
  } else {
    verdict = 'mixed'
  }
  const verdictLabels: Record<Verdict, string> = {
    favorable: '有可争取的空间',
    mixed: '有利有阻，重在做法',
    cautious: '先减阻，再推进',
    uncertain: '需以现实信息为准',
    paused: '暂停普通占卜建议',
  }
  const phases = [
    '事情尚在起步，先立住基本节奏',
    '基础正在形成，具体准备比空想更重要',
    '来到内外交界的转折，需要主动调整',
    '变化进入外部阶段，回应与互动会更关键',
    '主动掌握做法与边界，比等待更有效',
    '一个阶段接近收尾，宜复盘并稳定结果',
  ]
  const relationPhrases = {
    比和: '体用同气，自身节奏与所问之事较一致',
    用生体: '所问之事得到外部条件的生助',
    体克用: '你仍能主动影响这件事，但需要明确做法',
    体生用: '事情需要你先行投入，推进时也要顾及消耗',
    用克体: '外部条件形成制约，先处理卡点更重要',
  }
  const seasonalDescriptions = {
    旺: '主体力量较足',
    相: '主体得到月令生助',
    休: '主体处在休整阶段',
    囚: '主体受到月令牵制',
    死: '月令对主体助力较弱',
  }
  const phase = phases[cast.movingLine - 1]
  const relationPhrase = relationPhrases[cast.relation.kind]
  const seasonalPhrase = `体${cast.body.element}在${cast.monthElement}月令为${cast.seasonalState}，${seasonalDescriptions[cast.seasonalState]}`
  const positive = verdict === 'favorable' || (verdict === 'mixed' && cast.relation.favorable === true)
  const situation = `${cast.original.fullName}以上卦${cast.original.upper.name}的“${cast.original.upper.theme}”与下卦${cast.original.lower.name}的“${cast.original.lower.theme}”呈现当前处境。第${cast.movingLine}动爻提示${phase}。`
  const development = `互卦${cast.nuclear.fullName}提示过程中仍要留意${cast.nuclear.upper.name}的${cast.nuclear.upper.theme}与${cast.nuclear.lower.name}的${cast.nuclear.lower.theme}；变卦${cast.changed.fullName}显示，后续重心会转向${cast.changed.upper.theme}。`
  const tendency = verdict === 'favorable'
    ? `传统象意偏向“有可争取的空间”。${relationPhrase}，且${seasonalPhrase}。`
    : verdict === 'cautious'
      ? `传统象意偏向先减阻。${relationPhrase}，同时${seasonalPhrase}。`
      : `有利与阻力同时存在。${relationPhrase}，但${seasonalPhrase}，所以结果更依赖具体做法与现实条件。`
  return { positive, verdict, verdictLabel: verdictLabels[verdict], phase, relationPhrase, seasonalPhrase, situation, development, tendency }
}

function evidenceFor(cast: Cast, context: QuestionContext): EvidenceItem[] {
  return [
    {
      label: '问题取意',
      text: `本次识别为${context.intentLabel}，所问主题是${context.topic}${context.target !== 'none' ? `，时间范围为${context.targetLabel}` : ''}。`,
      source: 'modern',
    },
    {
      label: '本卦取象',
      text: `${cast.original.fullName}，上卦${cast.original.upper.name}象征${cast.original.upper.theme}，下卦${cast.original.lower.name}象征${cast.original.lower.theme}。白话卦辞：${cast.original.text.judgment}`,
      source: 'classical',
    },
    {
      label: '动爻变化',
      text: `${cast.original.text.lines[cast.movingLine - 1].label}：${cast.original.text.lines[cast.movingLine - 1].text}`,
      source: 'classical',
    },
    {
      label: '体用关系',
      text: `${cast.body.name}${cast.body.element}为体，${cast.use.name}${cast.use.element}为用，形成${cast.relation.label}。${cast.relation.summary}`,
      source: 'convention',
    },
    {
      label: '月令状态',
      text: `${cast.body.element}在${cast.monthElement}月令为${cast.seasonalState}。这是本版采用的旺相休囚死查表规则。`,
      source: 'convention',
    },
    {
      label: '互变过程',
      text: `互卦为${cast.nuclear.fullName}，变卦为${cast.changed.fullName}，分别用于观察内部过程与后续变化。`,
      source: 'convention',
    },
  ]
}

function baseBoundary(intent: QuestionContext['intent']): string {
  const common = '本结果是古梅花规则与本版本地约定形成的传统象意解读，用于整理思路和安排行动，不能保证现实预测准确，也不替代医疗、法律、投资等专业意见。'
  if (intent === 'sleep' || intent === 'wake') return `${common} 卦象不能给出可靠的精确钟表时刻。`
  if (intent === 'academic') return `${common} 卦象不能保证分数、排名或录取结果。`
  if (intent === 'health') return `${common} 卦象不能诊断疾病，也不能替代正规医疗评估。`
  return common
}

function followUpsFor(intent: QuestionContext['intent']): string[] {
  if (intent === 'sleep') return ['这个结论是怎么得出的？', '我今晚具体该怎么做？', '这件事有什么需要注意？']
  if (intent === 'wake') return ['为什么说的是醒来而不是入睡？', '我明天该怎么安排？', '卦象里哪一部分最相关？']
  if (intent === 'academic') return ['这个倾向有什么依据？', '接下来最该准备什么？', '能不能看出具体分数？']
  if (intent === 'health') return ['哪些情况需要及时就医？', '现在可以做哪些记录？', '为什么不能凭卦象诊断？']
  if (intent === 'choice') return ['这个倾向有什么依据？', '我具体该怎么选？', '有什么需要优先注意？']
  if (intent === 'relationship') return ['对方的态度能怎么看？', '我接下来该怎么做？', '这段关系要注意什么？']
  return ['这个结论是怎么得出的？', '接下来具体该怎么做？', '事情的发展要注意什么？']
}

function pausedReading(cast: Cast, context: QuestionContext): Interpretation {
  return {
    verdict: 'paused',
    verdictLabel: '现实安全优先',
    headline: context.safety.title,
    directAnswer: context.safety.message,
    tendency: '普通卦象解读已暂停。此刻不需要用占卜判断下一步。',
    situation: '识别到需要优先处理的健康或安全风险，现实求助比卦象建议更重要。',
    development: '在获得现实帮助、风险得到处理之前，不用卦象推测病情或危机结果。',
    action: context.safety.resources,
    caution: '不要用本工具的任何普通卦象内容替代急救、报警、医疗检查或专业支持。',
    evidence: [
      { label: '优先判断', text: '问题中出现健康紧急信号或自伤危机信号，因此启动安全优先规则。', source: 'modern' },
      { label: '原问题', text: cast.question, source: 'modern' },
    ],
    questionContext: context,
    followUps: [],
    boundary: '本工具不能处理紧急危险。请立即联系当地急救、报警或危机干预服务，并让可信任的人陪伴。',
  }
}

function sleepReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  const positiveSentence = frame.positive
    ? '传统象意偏向按原有节奏收尾，推进睡眠安排较顺'
    : '传统象意显示收尾过程容易被杂事或思绪打断，宜先减负再休息'
  if (context.target === 'today') {
    return {
      headline: '今晚宜规律收尾，不再继续拖延',
      directAnswer: `你问的是今天几点睡觉。以${cast.original.fullName}和第${cast.movingLine}动爻取象，${positiveSentence}。卦象不宜对应一个可靠钟点，更明确的建议是：今晚先完成收尾动作，再按原有上床节奏准备，不要把入睡时间一拖再拖。`,
      action: ['今晚把未完事项写下来，并设一个结束工作的明确动作', '睡前一小时减少新信息、新任务与临时决策', '今天按原有上床节奏准备，再依据真实困意微调'],
      caution: `${frame.relationPhrase}。今晚若越忙越晚，先停下新增任务，比寻找一个“吉利钟点”更有帮助。`,
    }
  }
  if (context.target === 'tomorrow') {
    return {
      headline: '明晚宜提前留出休息空间',
      directAnswer: `你问的是明天几点睡觉。${cast.original.fullName}与第${cast.movingLine}动爻显示，${positiveSentence}。明天不宜把休息时间交给临时决定，更适合提前为明晚留出一段结束事务、安静下来的空间，再按次日现实安排倒推作息。`,
      action: ['明天提前为晚间留出一段不处理事务的时间', '明晚避免把重要工作或高刺激活动拖到睡前', '明天按次日起床时间倒推准备节奏，并保留合理弹性'],
      caution: `${frame.relationPhrase}。明晚需要防止临时事务挤占休息，而不是反复寻找精确时刻。`,
    }
  }
  if (context.target === 'dayAfter') {
    return {
      headline: '后天入睡，宜从白天开始减负',
      directAnswer: `你问的是后天几点睡觉。以${cast.original.fullName}的象意与当前动爻看，${positiveSentence}。后天能否安稳收尾，更多取决于当天白天是否积累太多事务，因此宜在后晚之前完成主要事项，给休息留下清晰过渡。`,
      action: ['后天白天避免把可完成的事务不断推向晚上', '后晚先完成固定收尾，再进入安静休息的准备', '若后天之后有早起安排，提前一晚把必要物品准备好'],
      caution: `${frame.relationPhrase}。后晚若临时负担增多，应先减少安排，而不是焦虑地等待困意。`,
    }
  }
  if (context.target === 'week') {
    return {
      headline: '本周睡眠重在固定节奏',
      directAnswer: `你问的是${context.targetLabel}的入睡安排。${cast.original.fullName}所呈现的重点不是每天对应不同钟点，而是${frame.positive ? '固定收尾顺序，让身体逐渐适应稳定节奏' : '先减少打断作息的干扰，再逐步稳定睡眠'}。第${cast.movingLine}动爻提示${frame.phase}。`,
      action: ['本周选择一个可执行的收尾顺序，并尽量保持一致', '记录哪类事务最容易拖延入睡，逐项减少', '若持续失眠或白天明显受影响，及时寻求专业帮助'],
      caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。稳定比偶尔早睡一次更重要。`,
    }
  }
  return {
    headline: '入睡的关键在于收尾，而非硬等困意',
    directAnswer: `你问的是“${cast.question}”。以${cast.original.fullName}与第${cast.movingLine}动爻取象，${positiveSentence}。传统象意在这里强调规律结束当天事务，不适合替你指定一个精确钟点。先把现实安排与身体信号放在一起判断。`,
    action: ['固定一个结束当天事务的明确信号', '睡前一小时减少新任务与新信息', '长期入睡困难时记录诱因，并在需要时寻求专业帮助'],
    caution: `${frame.relationPhrase}。不要用一个钟点制造新的睡眠焦虑。`,
  }
}

function wakeReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  const relationSentence = frame.positive
    ? '传统象意偏向按原有安排醒来，节奏较容易衔接'
    : '传统象意显示醒来节奏容易受前一晚状态影响，宜提前留出缓冲'
  if (context.target === 'today') {
    return {
      headline: '今天醒来，先让现实安排优先',
      directAnswer: `你问的是今天几点睡醒，不是几点入睡。${cast.original.fullName}与第${cast.movingLine}动爻显示，${relationSentence}。醒来时间不能由卦象精确指定，今天更应以已经确定的课程、工作、出行或照护安排为准，并预留洗漱和必要缓冲。`,
      action: ['今天以最早且必须履行的安排确定起床边界', '闹钟与现实安排保持一致，避免反复延后打乱节奏', '把醒来后第一件必要的事提前写清，减少早晨忙乱'],
      caution: `${frame.relationPhrase}。今天不要把卦象当作可以取代闹钟或既定日程的时间表。`,
    }
  }
  if (context.target === 'tomorrow') {
    return {
      headline: '明天醒来，宜按现实安排提前准备',
      directAnswer: `你问的是明天几点睡醒，不是几点入睡。以${cast.original.fullName}及第${cast.movingLine}动爻取象，${relationSentence}。明天醒来不宜等身体自然给出一个钟点，应先核对明天最早的课程、工作或出行安排，再倒推起床时间，并把前一晚的准备纳入考虑。`,
      action: ['明天按最早课程、工作或出行安排倒推起床时间', '今晚提前准备明天需要的物品，减少醒来后的忙乱', '明早闹钟只保留必要设置，并为洗漱与通勤留出缓冲'],
      caution: `${frame.relationPhrase}。明早的节奏取决于现实安排与前晚状态，卦象不能保证在某个钟点自然醒来。`,
    }
  }
  if (context.target === 'dayAfter') {
    return {
      headline: '后天醒来，重点在前一天留出余地',
      directAnswer: `你问的是后天几点睡醒，不是几点入睡。${cast.original.fullName}与第${cast.movingLine}动爻提示，${relationSentence}。后天应先看当天的现实任务，再把准备放到前一天完成，避免临时变化打乱起床安排。`,
      action: ['后天先确认最早必须到达或完成的安排', '前一天晚上提前准备物品与闹钟，不把事务留到清晨', '后早为洗漱、用餐和出行留出真实缓冲'],
      caution: `${frame.relationPhrase}。后天不要依赖未经现实验证的“自然醒时刻”。`,
    }
  }
  return {
    headline: '你问的是醒来时间，不是入睡时间',
    directAnswer: `你问的是“${cast.question}”。这里应按醒来或起床来理解，而不是入睡。${cast.original.fullName}与第${cast.movingLine}动爻显示，${relationSentence}。可靠做法是以现实日程确定起床边界，再按需要设置闹钟与准备流程。`,
    action: ['先确认需要在什么时间前完成什么现实安排', '按必要起床时间设置闹钟，并留出准备缓冲', '连续出现过早醒或醒后不适时，记录情况并寻求专业帮助'],
    caution: `${frame.relationPhrase}。卦象不能替代日程、闹钟或医学评估。`,
  }
}

function academicReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  const stage = context.academicStage ?? '学业'
  const person = context.topic.startsWith('自己的') ? '你所问的人' : context.topic.replace(/的[^的]+$/, '')
  const subjectText = context.subject === 'other' ? person : '当事人'
  const positive = frame.positive
  let directAnswer: string
  if (stage === '中考' || stage === '高考') {
    directAnswer = `你问的是${context.topic}。以${cast.original.fullName}、第${cast.movingLine}动爻及${cast.relation.label}取象，${positive ? '传统倾向偏向基础扎实、方法得当时结果可争取' : '传统倾向显示结果仍有条件，不能只凭期待作判断'}。${stage}成绩由备考基础、临场状态与实际情况共同决定，当前最有用的是核对${subjectText}的薄弱点、近期真实测评与考试准备，而不是据此指定分数。`
  } else if (stage === '录取') {
    directAnswer = `你问的是${context.topic}。${cast.original.fullName}与第${cast.movingLine}动爻显示，${positive ? '传统象意偏向存在可争取的路径，但仍要核对现实条件' : '传统象意偏向结果受具体规则与条件制约，不宜先下确定结论'}。录取应以分数、位次、志愿、招生计划与官方规则为准，当前应把可核对的信息与备选路径落实到清单。`
  } else {
    directAnswer = `你问的是${context.topic}。以${cast.original.fullName}与第${cast.movingLine}动爻取象，${positive ? '传统倾向偏向通过持续准备改善结果' : '传统倾向显示需要先调整方法或补足条件，不能只等结果出现'}。${stage}更适合用真实任务、测评和反馈校准进展，卦象不能替代对${subjectText}实际学习情况的判断。`
  }
  const actions = stage === '中考' || stage === '高考'
    ? ['把近期错题按知识点归类，优先补最影响得分的两三类问题', '核对考试时间、证件、用品与作息，减少非知识性失误', '用最近一次真实测评校准预期，不用卦象指定分数或排名']
    : stage === '录取'
      ? ['核对官方招录规则、位次要求与关键时间节点', '把可选路径、材料与备选方案写成可执行清单', '只以官方渠道确认结果，不用卦象代替录取判断']
      : ['把目标拆成可检查的学习任务，并找出当前最大薄弱点', '用真实练习与反馈检验方法，而不是只凭感觉判断', '保持稳定作息与求助渠道，遇到具体问题及时处理']
  return {
    headline: positive ? '结果可争取，关键在把准备落到实处' : '结果仍有条件，先补足可改变的部分',
    directAnswer,
    action: actions,
    caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。任何传统象意都不能保证${stage}的分数、排名或录取结果。`,
  }
}

function healthReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  return {
    headline: '身体问题需要具体症状与医学判断',
    directAnswer: `你问的是${context.topic}。卦象不能诊断疾病，也无法仅凭起卦判断身体究竟出了什么问题。${cast.original.fullName}的象意只能用于提醒你${frame.positive ? '先恢复节律、减少消耗' : '先减少负担并关注持续不适'}，不能替代医学判断。现在应先明确具体不适的部位、持续时间、诱因与严重程度，再决定观察或就医。`,
    action: ['记录不适的部位、持续时间、诱因与严重程度', '保证基本休息、饮食与规律生活，不用卦象自行诊断或用药', '症状持续、反复、加重或影响日常生活时，及时接受正规医疗评估'],
    caution: '若出现胸痛、呼吸困难、意识异常、大出血等紧急表现，应立即寻求急诊帮助，不等待卦象解读。',
  }
}

function workReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  return {
    headline: frame.positive ? '有推进空间，先把关键条件说清' : '先处理卡点，再谈加快推进',
    directAnswer: `你问的是${context.topic}。从${cast.original.fullName}的“${cast.original.upper.theme}／${cast.original.lower.theme}”与${cast.relation.label}看，${frame.positive ? '事情存在可主动推进的空间，明确沟通与具体步骤会增强把握' : '当前存在需要先解决的制约，直接催促未必有效'}。第${cast.movingLine}动爻提示${frame.phase}，变卦${cast.changed.fullName}则显示后续应把重心转向${cast.changed.upper.theme}。`,
    action: ['把目标、责任人、完成标准与现实限制写成可执行清单', '围绕最关键的卡点完成一次具体沟通，不靠猜测代替确认', '设置一个可观察的进展节点，依据真实反馈调整下一步'],
    caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。工作判断最终取决于资源、承诺与执行，不取决于卦象本身。`,
  }
}

function relationshipReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  return {
    headline: frame.positive ? '有沟通改善的空间，仍以真实回应为准' : '先看清真实回应，不替对方作结论',
    directAnswer: `你问的是${context.topic}。以${cast.original.fullName}的“${cast.original.upper.theme}／${cast.original.lower.theme}”与${cast.relation.label}取象，${frame.positive ? '这段关系有通过清楚沟通改善的空间，但需要双方真实参与' : '这段关系中存在需要澄清的阻碍，不宜只凭自己的推测定义对方态度'}。第${cast.movingLine}动爻提示${frame.phase}，真正可靠的判断来自持续、可观察的回应。`,
    action: ['把自己的感受、需要与边界用具体、可理解的话说明', '观察对方持续而真实的行动，不只解读单句话或一时情绪', '若关系涉及控制、威胁或暴力，优先寻求现实支持与安全保护'],
    caution: `${frame.relationPhrase}。卦象不能读出另一个人的真实想法，也不能代替双方的沟通与选择。`,
  }
}

function choiceOptions(question: string): [string, string] | null {
  const text = question.replace(/[？?。]/g, '')
  const parts = text.split('还是')
  if (parts.length === 2) {
    const left = parts[0].replace(/^.*?选择/, '').trim()
    const right = parts[1].trim()
    if (left && right) return [left.slice(-18), right.slice(0, 18)]
  }
  return null
}

function choiceReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  const options = choiceOptions(cast.question)
  let directAnswer: string
  if (options) {
    directAnswer = `你问的是在“${options[0]}”与“${options[1]}”之间怎么选。卦象不能替你作出唯一正确的决定。结合${cast.original.fullName}与${cast.relation.label}，${frame.positive ? '当前可以优先考察更能落实、代价更可控的一项' : '当前不宜仓促重投入，更适合先选择便于验证、也便于退出的一项'}。第${cast.movingLine}动爻提示${frame.phase}，变卦${cast.changed.fullName}提醒后续重心在${cast.changed.upper.theme}。`
  } else {
    const decision = context.topic.replace(/^我要不要|^要不要|^该不该/, '').trim() || '这件事'
    directAnswer = `你问的是要不要${decision}。以${cast.original.fullName}、第${cast.movingLine}动爻与${cast.relation.label}取象，${frame.positive ? '传统倾向偏向可以行动，但应先明确条件并小步验证' : '传统倾向偏向先暂缓大步投入，把制约与成本弄清后再决定'}。这不是替你保证某个选择正确，而是指出当前更稳妥的决策节奏。`
  }
  return {
    headline: frame.positive ? '可以小步行动，但先明确条件与代价' : '先不急着重投入，把关键条件查清',
    directAnswer,
    action: ['分别写出每个选项最重要的收益、代价与不可逆后果', '用一次低成本的现实验证代替反复猜测', '设定决策截止点与复查条件，不用卦象替代现实责任'],
    caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。选择没有由卦象担保的标准答案，需要由你承担现实结果。`,
  }
}

function timeReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  return {
    headline: '更适合判断阶段，不宜指定具体日期',
    directAnswer: `你问的是${context.topic}什么时候。梅花象意更适合观察进展到哪一阶段，不能给出可靠的具体日期。${cast.original.fullName}与第${cast.movingLine}动爻显示，${frame.phase}；${frame.positive ? '当关键条件逐步具备时，进展会比现在更清楚' : '在主要卡点解除之前，时间仍可能继续后移'}。互卦${cast.nuclear.fullName}提示过程中要留意${cast.nuclear.lower.theme}。`,
    action: ['找出真正决定进展的一个关键前提', '为这件事设定现实可观察的检查节点', '条件出现后再加速，不因焦虑提前认定结果'],
    caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。不要把象意中的阶段判断当成确定日历。`,
  }
}

function outcomeReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  return {
    headline: frame.positive ? '有可争取的空间，结果取决于条件与行动' : '结果尚不宜乐观，先改变可影响的部分',
    directAnswer: `你问的是${context.topic}能不能成。以${cast.original.fullName}、第${cast.movingLine}动爻与${cast.relation.label}取象，${frame.positive ? '传统倾向偏向存在可争取的空间' : '传统倾向偏向结果仍受制约，不能只凭愿望判断'}。第${cast.movingLine}动爻提示${frame.phase}，变卦${cast.changed.fullName}显示后续重心在${cast.changed.upper.theme}。因此结论不是保证成功，而是指出目前应把注意力放在可改变的条件上。`,
    action: ['列出决定结果的两三个现实条件，并逐项核对', '先完成自己能够控制且最重要的一步', '用真实反馈修正预期，不把倾向当成事实保证'],
    caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。现实结果不能由卦象担保。`,
  }
}

function generalReading(cast: Cast, context: QuestionContext, frame: Frame): Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'> {
  return {
    headline: frame.positive ? '有可主动推进之处，也要看清条件' : '先辨清处境与限制，再决定下一步',
    directAnswer: `你问的是“${cast.question}”。${cast.original.fullName}以上卦${cast.original.upper.name}的${cast.original.upper.theme}与下卦${cast.original.lower.name}的${cast.original.lower.theme}回应当前处境，${frame.relationPhrase}。第${cast.movingLine}动爻提示${frame.phase}，变卦${cast.changed.fullName}则显示后续重点会转向${cast.changed.upper.theme}。就这个问题而言，${frame.positive ? '可以先主动推进最明确、最可控的一步' : '应先处理最明显的阻碍，再扩大行动'}。`,
    action: ['把原问题拆成已经知道与仍待确认的两部分', '选择一个自己能够控制且可验证的行动', '根据现实反馈继续调整，不用卦象代替事实判断'],
    caution: `${frame.relationPhrase}，${frame.seasonalPhrase}。${context.topic}仍需以具体事实与你的现实选择为准。`,
  }
}

export function interpretQuestion(cast: Cast, options: InterpretationOptions = {}): Interpretation {
  const context = parseQuestion(cast.question)
  if (options.academicStage) context.academicStage = options.academicStage
  if (context.safety.level === 'crisis' || context.safety.level === 'urgent') return pausedReading(cast, context)
  const frame = frameFor(cast)
  let content: Pick<Interpretation, 'headline' | 'directAnswer' | 'action' | 'caution'>
  switch (context.intent) {
    case 'sleep': content = sleepReading(cast, context, frame); break
    case 'wake': content = wakeReading(cast, context, frame); break
    case 'academic': content = academicReading(cast, context, frame); break
    case 'health': content = healthReading(cast, context, frame); break
    case 'work': content = workReading(cast, context, frame); break
    case 'relationship': content = relationshipReading(cast, context, frame); break
    case 'choice': content = choiceReading(cast, context, frame); break
    case 'time': content = timeReading(cast, context, frame); break
    case 'outcome': content = outcomeReading(cast, context, frame); break
    default: content = generalReading(cast, context, frame)
  }
  const health = context.safety.level === 'health'
  return {
    ...content,
    verdict: health ? 'uncertain' : frame.verdict,
    verdictLabel: health ? '需要现实医学信息' : frame.verdictLabel,
    tendency: health ? '健康判断不能由体用与月令推导。传统象意最多用于提醒生活节律，不构成医学诊断。' : frame.tendency,
    situation: frame.situation,
    development: health ? '身体问题的发展需要依据真实症状、检查与医生判断，不能由互卦或变卦推测病程。' : frame.development,
    evidence: evidenceFor(cast, context),
    questionContext: context,
    followUps: followUpsFor(context.intent),
    boundary: baseBoundary(context.intent),
  }
}
