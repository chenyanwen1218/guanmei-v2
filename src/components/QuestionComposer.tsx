import { useMemo } from 'react'
import { ArrowRight, BookOpenCheck, CalendarClock, Check, CircleHelp, Hash, Languages, LockKeyhole, ScanText, ShieldCheck, Shuffle, Sparkles } from 'lucide-react'
import { beijingNowInput } from '../core/calendar'
import { parseQuestion } from '../core/question'
import type { CastMethod, Intent } from '../core/types'

export interface ComposerState {
  question: string
  method: CastMethod
  at: string
  first: string
  second: string
  characters: string
  seed: string
  dayBoundary: 'zi-change' | 'natural-day'
  academicStage: string
}

export function createComposerState(question = ''): ComposerState {
  return {
    question,
    method: 'time',
    at: beijingNowInput(),
    first: '',
    second: '',
    characters: '',
    seed: '',
    dayBoundary: 'zi-change',
    academicStage: 'auto',
  }
}

interface Props {
  value: ComposerState
  onChange: (patch: Partial<ComposerState>) => void
  onCast: () => void
  error: string
}

const EXAMPLES = ['明天几点睡醒？', '我想看看外甥女的中考成绩', '这份工作项目能不能推进？']

const METHODS: { value: CastMethod; label: string; note: string; icon: typeof CalendarClock }[] = [
  { value: 'time', label: '当前时间', note: '以年月日时起卦', icon: CalendarClock },
  { value: 'numbers', label: '两数起卦', note: '用两个数字，可复核', icon: Hash },
  { value: 'characters', label: '汉字起卦', note: '按真实笔画取数', icon: Languages },
  { value: 'random', label: '随机起卦', note: '留下种子，可重现', icon: Shuffle },
]

function guidanceFor(intent: Intent): string {
  if (intent === 'sleep') return '会区分今天、明天与后天，并按你的实际入睡安排分别解读。'
  if (intent === 'wake') return '会明确按醒来或起床理解，不会把醒来问题误当成入睡问题。'
  if (intent === 'academic') return '会保留代问对象与考试阶段，给出象意倾向和准备行动，不虚构分数。'
  if (intent === 'health') return '会优先说明健康边界与现实照护，不用卦象诊断疾病。'
  if (intent === 'relationship') return '会把关系、沟通与真实回应分开，不替你猜测另一个人的想法。'
  if (intent === 'work') return '会把所问的工作事项、当前卡点与可执行的下一步放在一起。'
  if (intent === 'choice') return '会给出选择的条件、代价与验证方法，不用含糊的吉凶代替决定。'
  return '会结合原问题、本卦、动爻与体用关系，形成直接结论和具体行动。'
}

export function QuestionComposer({ value, onChange, onCast, error }: Props) {
  const context = useMemo(() => {
    if (!value.question.trim()) return null
    try { return parseQuestion(value.question) } catch { return null }
  }, [value.question])

  return (
    <div className="question-workspace">
      <form className="composer-card surface-card" onSubmit={(event) => { event.preventDefault(); onCast() }} noValidate>
        <div className="section-heading composer-heading">
          <div>
            <h2>写下你真正想知道的事</h2>
            <p>谁、什么事、什么时间范围，写得越清楚，解析越具体。</p>
          </div>
          <span className="quiet-badge"><LockKeyhole size={13} /> 本地处理</span>
        </div>

        <div className="field-block question-field">
          <div className="field-label-row">
            <label htmlFor="question">你所问的事</label>
            <span>{Array.from(value.question).length}/200</span>
          </div>
          <textarea
            id="question"
            value={value.question}
            onChange={(event) => onChange({ question: event.target.value })}
            maxLength={220}
            aria-invalid={!!error && !value.question.trim()}
            aria-describedby={error ? 'question-error' : 'question-help'}
            placeholder="例如：明天几点睡醒？我想知道明早该怎么安排。"
          />
          {error && <p className="field-error" id="question-error" role="alert">{error}</p>}
          {!error && <p className="field-help" id="question-help">一个问题只问一件具体的事，避免把多件事混在同一卦里。</p>}
          <div className="example-row" aria-label="问题示例">
            <span>试试这样问</span>
            {EXAMPLES.map((example) => <button type="button" key={example} onClick={() => onChange({ question: example })}>{example}</button>)}
          </div>
        </div>

        {context && (
          <div className={`live-understanding ${context.safety.level === 'crisis' || context.safety.level === 'urgent' ? 'is-urgent' : ''}`}>
            <ScanText size={19} />
            <div>
              <strong>已理解这个问题</strong>
              <p>{context.intentLabel} · {context.topic}{context.target !== 'none' ? ` · ${context.targetLabel}` : ''}</p>
            </div>
            <Check size={17} aria-hidden="true" />
          </div>
        )}

        <fieldset className="method-fieldset">
          <legend>选择起卦方式</legend>
          <div className="method-grid">
            {METHODS.map(({ value: method, label, note, icon: Icon }) => (
              <label className={`method-card ${value.method === method ? 'is-selected' : ''}`} key={method}>
                <input type="radio" name="cast-method" value={method} checked={value.method === method} onChange={() => onChange({ method })} />
                <span className="method-icon"><Icon size={19} /></span>
                <span className="method-copy"><strong>{label}</strong><small>{note}</small></span>
                <span className="method-check">{value.method === method && <Check size={14} />}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="method-detail">
          {value.method === 'time' && (
            <>
              <div className="two-fields">
                <div className="field-block">
                  <label htmlFor="cast-at">起卦时间</label>
                  <input id="cast-at" type="datetime-local" value={value.at} min="1901-01-01T00:00" max="2099-12-31T23:59" onChange={(event) => onChange({ at: event.target.value })} />
                </div>
                <div className="field-block">
                  <label htmlFor="day-boundary">日界规则</label>
                  <select id="day-boundary" value={value.dayBoundary} onChange={(event) => onChange({ dayBoundary: event.target.value as ComposerState['dayBoundary'] })}>
                    <option value="zi-change">子时换日，23点后按次日</option>
                    <option value="natural-day">自然日，午夜后换日</option>
                  </select>
                </div>
              </div>
              <p className="field-help">按北京时间换算农历。闰月与换日约定会在取数过程中明确列出。</p>
            </>
          )}
          {value.method === 'numbers' && (
            <>
              <div className="two-fields">
                <div className="field-block"><label htmlFor="first-number">第一个数，取上卦</label><input id="first-number" inputMode="numeric" type="number" min="1" max="999999999" value={value.first} onChange={(event) => onChange({ first: event.target.value })} placeholder="例如 8" /></div>
                <div className="field-block"><label htmlFor="second-number">第二个数，取下卦</label><input id="second-number" inputMode="numeric" type="number" min="1" max="999999999" value={value.second} onChange={(event) => onChange({ second: event.target.value })} placeholder="例如 17" /></div>
              </div>
              <p className="field-help">请输入两个正整数。两数相加取动爻，完整算式会在结果中展开。</p>
            </>
          )}
          {value.method === 'characters' && (
            <>
              <div className="field-block"><label htmlFor="characters">用于起卦的汉字</label><input id="characters" value={value.characters} maxLength={80} onChange={(event) => onChange({ characters: event.target.value })} placeholder="输入 2 至 64 个汉字" /></div>
              <p className="field-help">按字符笔画表计数。未收录的字会明确提示，不用字符编码冒充笔画。</p>
            </>
          )}
          {value.method === 'random' && (
            <>
              <div className="field-block"><label htmlFor="random-seed">随机种子，可留空</label><input id="random-seed" inputMode="numeric" type="number" min="1" max="4294967295" value={value.seed} onChange={(event) => onChange({ seed: event.target.value })} placeholder="留空会自动生成" /></div>
              <p className="field-help">同一种子会得到同一卦。种子随本地卦记保存，不会发送到外部服务。</p>
            </>
          )}
        </div>

        {context?.intent === 'academic' && (
          <div className="field-block academic-field">
            <label htmlFor="academic-stage">考试或学习阶段</label>
            <select id="academic-stage" value={value.academicStage} onChange={(event) => onChange({ academicStage: event.target.value })}>
              <option value="auto">按问题自动识别{context.academicStage ? `，当前为${context.academicStage}` : ''}</option>
              <option value="中考">中考</option><option value="高考">高考</option><option value="考研">考研</option><option value="考公">考公</option><option value="期末考试">期末考试</option><option value="录取">录取</option><option value="学业">一般学业</option>
            </select>
          </div>
        )}

        <div className="composer-actions">
          <span><ShieldCheck size={15} /> 不上传问题，不需要账号</span>
          <button className="primary-button cast-button" type="submit"><Sparkles size={18} /> 起卦并解读 <ArrowRight size={17} /></button>
        </div>
      </form>

      <aside className="understanding-column">
        <section className="understanding-card">
          <div className="understanding-icon"><BookOpenCheck size={23} /></div>
          {context ? (
            <>
              <h2>这次会怎样解读</h2>
              <p className="understanding-lead">{guidanceFor(context.intent)}</p>
              <dl className="context-list">
                <div><dt>所问对象</dt><dd>{context.subject === 'other' ? '他人或代问对象' : context.subject === 'self' ? '本人' : '问题中的对象'}</dd></div>
                <div><dt>问题类型</dt><dd>{context.intentLabel}</dd></div>
                <div><dt>时间范围</dt><dd>{context.target === 'none' ? '按问题实际语境' : context.targetLabel}</dd></div>
                <div><dt>本次重点</dt><dd>{context.action}</dd></div>
              </dl>
              {context.safety.level !== 'none' && (
                <div className="safety-preview"><CircleHelp size={18} /><div><strong>{context.safety.title}</strong><p>{context.safety.message}</p></div></div>
              )}
            </>
          ) : (
            <>
              <h2>先问清楚，再看明白</h2>
              <p className="understanding-lead">观象不会把同一段卦辞套给所有问题，而是先确定你在问谁、问什么、问哪个时间。</p>
              <div className="anatomy-example">
                <span>一个清楚的问题</span>
                <strong>谁 + 什么事 + 时间范围</strong>
                <p>例如“外甥女的中考成绩如何”，比“帮我看看”更有助于形成具体解析。</p>
              </div>
            </>
          )}
        </section>
        <section className="deliverables-card">
          <h3>你会得到什么</h3>
          <ol>
            <li><span>1</span><div><strong>直接结论</strong><p>先回答你的问题，再展开象意依据。</p></div></li>
            <li><span>2</span><div><strong>事情怎样变化</strong><p>结合本卦、互卦、动爻与变卦说明过程。</p></div></li>
            <li><span>3</span><div><strong>现在可以怎么做</strong><p>给出与这个问题相关的具体行动与边界。</p></div></li>
          </ol>
        </section>
      </aside>
    </div>
  )
}
