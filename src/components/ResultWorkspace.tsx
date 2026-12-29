import { useState } from 'react'
import { ArrowRight, Bookmark, Check, ChevronDown, CircleDot, Copy, Info, MessageCircle, NotebookPen, Save, Send, ShieldAlert, Sparkles } from 'lucide-react'
import { displayCivilTime } from '../core/calendar'
import type { EvidenceItem, ReadingRecord } from '../core/types'
import { HexagramLines } from './HexagramLines'

interface Props {
  record: ReadingRecord
  saved: boolean
  onSave: () => void
  onBookmark: () => void
  onCopy: () => void
  onNoteChange: (note: string) => void
  onFollowUp: (question: string) => string
}

const SOURCE_LABELS: Record<EvidenceItem['source'], string> = {
  classical: '经典与白话释义',
  convention: '古法规则与本版约定',
  modern: '问题理解与生活建议',
}

function methodLabel(record: ReadingRecord): string {
  const method = record.cast.input.method
  if (method === 'time') return '年月日时起卦'
  if (method === 'numbers') return '两数起卦'
  if (method === 'characters') return '汉字笔画起卦'
  return '随机种子起卦'
}

export function ResultWorkspace({ record, saved, onSave, onBookmark, onCopy, onNoteChange, onFollowUp }: Props) {
  const [followUp, setFollowUp] = useState('')
  const [followUpError, setFollowUpError] = useState('')
  const interpretation = record.interpretation
  const cast = record.cast
  const paused = interpretation.verdict === 'paused'

  function submitFollowUp(question: string) {
    setFollowUpError('')
    try {
      onFollowUp(question)
      setFollowUp('')
    } catch (error) {
      setFollowUpError(error instanceof Error ? error.message : '暂时无法回答这个追问。')
    }
  }

  return (
    <section className={`result-workspace ${paused ? 'safety-paused' : ''}`} aria-labelledby="result-heading">
      <header className="result-header">
        <div>
          <span className="result-kicker">本次所问</span>
          <h2 id="result-heading" tabIndex={-1}>{cast.question}</h2>
          <p>{displayCivilTime(cast.input.at)} · {methodLabel(record)} · {cast.original.fullName}，第{cast.movingLine}爻动</p>
        </div>
        <div className="result-actions">
          <button type="button" className={`icon-button ${record.bookmarked ? 'is-active' : ''}`} onClick={onBookmark} aria-label={record.bookmarked ? '取消收藏' : '收藏此卦'} title={record.bookmarked ? '取消收藏' : '收藏此卦'}><Bookmark size={18} fill={record.bookmarked ? 'currentColor' : 'none'} /></button>
          <button type="button" className="secondary-button" onClick={onCopy}><Copy size={16} /> 复制解析</button>
          <button type="button" className="secondary-button" onClick={onSave} disabled={saved}>{saved ? <Check size={16} /> : <Save size={16} />}{saved ? '已存卦记' : '存入卦记'}</button>
        </div>
      </header>

      <article className={`direct-answer-card ${paused ? 'urgent-card' : ''}`}>
        <div className="direct-answer-top">
          <span className="answer-icon">{paused ? <ShieldAlert size={23} /> : <Sparkles size={23} />}</span>
          <div><span>直接结论</span><span className={`verdict-badge verdict-${interpretation.verdict}`}>{interpretation.verdictLabel}</span></div>
        </div>
        <h3>{interpretation.headline}</h3>
        <p className="direct-answer-text">{interpretation.directAnswer}</p>
        <div className="answer-lower-grid">
          <div className="action-plan">
            <h4>{paused ? '现在优先做什么' : '现在可以怎么做'}</h4>
            {interpretation.action.length > 0 ? <ol>{interpretation.action.map((action, index) => <li key={action}><span>{index + 1}</span><p>{action}</p></li>)}</ol> : <p>普通行动建议已暂停。</p>}
          </div>
          <div className="answer-boundary">
            <Info size={18} />
            <div><h4>判断边界</h4><p>{interpretation.boundary}</p></div>
          </div>
        </div>
      </article>

      {!paused && (
        <div className="result-detail-grid">
          <div className="reading-column">
            <section className="surface-card narrative-card">
              <div className="section-title"><CircleDot size={19} /><h3>象意怎样形成</h3></div>
              <div className="narrative-block"><span>当前处境</span><p>{interpretation.situation}</p></div>
              <div className="narrative-block"><span>过程与变化</span><p>{interpretation.development}</p></div>
              <div className="narrative-block tendency-block"><span>传统倾向</span><p>{interpretation.tendency}</p></div>
              <div className="caution-line"><Info size={17} /><p>{interpretation.caution}</p></div>
            </section>

            <section className="surface-card evidence-card">
              <div className="section-title"><Sparkles size={19} /><h3>为什么这样解</h3></div>
              <p className="section-intro">把结论拆开，可以逐条核对来源。经典、规则与生活建议没有混在一起。</p>
              <div className="evidence-list">
                {interpretation.evidence.map((item, index) => (
                  <details key={`${item.label}-${index}`} open={index === 1}>
                    <summary><span><strong>{item.label}</strong><small>{SOURCE_LABELS[item.source]}</small></span><ChevronDown size={17} /></summary>
                    <p>{item.text}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className="surface-card follow-up-card">
              <div className="section-title"><MessageCircle size={19} /><h3>沿这一卦继续问</h3></div>
              <p className="section-intro">追问沿用原问题与原卦，不会把追问误当成重新起卦。</p>
              <div className="follow-up-prompts">
                {interpretation.followUps.map((prompt) => <button type="button" key={prompt} onClick={() => submitFollowUp(prompt)}>{prompt}<ArrowRight size={14} /></button>)}
              </div>
              <form className="follow-up-form" onSubmit={(event) => { event.preventDefault(); submitFollowUp(followUp) }}>
                <label className="sr-only" htmlFor="follow-up-input">继续追问</label>
                <input id="follow-up-input" value={followUp} maxLength={200} onChange={(event) => setFollowUp(event.target.value)} placeholder="例如：这个结论的依据是什么？" />
                <button type="submit" className="primary-button" aria-label="发送追问" disabled={!followUp.trim()}><Send size={17} /></button>
              </form>
              {followUpError && <p className="field-error" role="alert">{followUpError}</p>}
              {record.followUps.length > 0 && (
                <div className="follow-up-thread" aria-live="polite">
                  {record.followUps.map((item) => <article key={item.id}><strong>{item.question}</strong><p>{item.answer}</p></article>)}
                </div>
              )}
            </section>
          </div>

          <aside className="hexagram-column">
            <section className="surface-card hexagram-board">
              <div className="section-title"><CircleDot size={19} /><h3>这一卦的盘面</h3></div>
              <div className="hexagram-triple">
                <div className="hexagram-item is-original"><span>本卦</span><HexagramLines hexagram={cast.original} movingLine={cast.movingLine} highlighted /><strong>{cast.original.fullName}</strong><small>第{cast.movingLine}爻动</small></div>
                <div className="hexagram-item"><span>互卦</span><HexagramLines hexagram={cast.nuclear} compact /><strong>{cast.nuclear.fullName}</strong><small>观察过程</small></div>
                <div className="hexagram-item"><span>变卦</span><HexagramLines hexagram={cast.changed} compact /><strong>{cast.changed.fullName}</strong><small>观察变化</small></div>
              </div>
              <div className="body-use-summary">
                <div><span>体卦</span><strong>{cast.body.name} · {cast.body.element}</strong></div>
                <ArrowRight size={17} />
                <div><span>用卦</span><strong>{cast.use.name} · {cast.use.element}</strong></div>
              </div>
              <div className="relation-summary"><strong>{cast.relation.label}</strong><p>{cast.relation.summary}</p><small>{cast.body.element}在{cast.monthElement}月令为{cast.seasonalState}</small></div>
              <details className="calculation-details">
                <summary>查看完整取数过程 <ChevronDown size={16} /></summary>
                <ol>{cast.calculation.steps.map((step) => <li key={step.label}><strong>{step.label}</strong><code>{step.formula}</code><b>{step.result}</b><p>{step.note}</p></li>)}</ol>
                {cast.calendar && <div className="calendar-receipt"><span>历法依据</span><p>{cast.calendar.solarDate} · {cast.calendar.lunarDate} · {cast.calendar.ganZhiDay}</p></div>}
              </details>
            </section>

            <section className="surface-card note-card">
              <div className="section-title"><NotebookPen size={19} /><h3>留给自己的复盘</h3></div>
              <p className="section-intro">事情发生后，记录真实结果。这里不会生成虚构的准确率。</p>
              <label className="sr-only" htmlFor="reflection-note">复盘笔记</label>
              <textarea id="reflection-note" value={record.note} maxLength={10000} onChange={(event) => onNoteChange(event.target.value)} placeholder="事情后来怎样发展？哪些判断对你有帮助？" />
              <span className="note-status">{saved ? '笔记会随这条本地卦记保存' : '存入卦记后，笔记会保存在这台设备'}</span>
            </section>
          </aside>
        </div>
      )}
    </section>
  )
}
