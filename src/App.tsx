import { useEffect, useRef, useState } from 'react'
import { BookOpen, CheckCircle2, History, LockKeyhole, MessageCircle, ShieldAlert, X } from 'lucide-react'
import { answerFollowUp } from './core/follow-up'
import { createCast } from './core/divination'
import { interpretQuestion } from './core/interpretation'
import { clearDraft, createRecordId, exportRecords, importRecords, loadDraft, loadHistory, saveDraft, saveHistory } from './core/storage'
import type { CastInput, FollowUp, ReadingRecord } from './core/types'
import { GuideView } from './components/GuideView'
import { HistoryView } from './components/HistoryView'
import { QuestionComposer, createComposerState, type ComposerState } from './components/QuestionComposer'
import { ResultWorkspace } from './components/ResultWorkspace'

type View = 'ask' | 'history' | 'guide'

function initialView(): View {
  const value = window.location.hash.replace(/^#\/?/, '')
  return value === 'history' || value === 'guide' ? value : 'ask'
}

function BrandMark() {
  return <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="10" /><path d="M10 11h20M10 20h20M10 29h20" /><path className="brand-accent" d="M18 11v18" /></svg>
}

export default function App() {
  const [initialHistory] = useState(() => loadHistory())
  const [view, setView] = useState<View>(initialView)
  const [composer, setComposer] = useState<ComposerState>(() => createComposerState(loadDraft()))
  const [records, setRecords] = useState<ReadingRecord[]>(initialHistory.records)
  const [historyError, setHistoryError] = useState<string | null>(initialHistory.error)
  const [historyBlocked] = useState(!!initialHistory.error)
  const [current, setCurrent] = useState<ReadingRecord | null>(null)
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState('')
  const focusResult = useRef(false)

  useEffect(() => {
    const onHashChange = () => setView(initialView())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => { saveDraft(composer.question) }, [composer.question])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!current || !focusResult.current) return
    focusResult.current = false
    const frame = window.requestAnimationFrame(() => {
      const heading = document.getElementById('result-heading')
      heading?.focus({ preventScroll: true })
      heading?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [current?.id])

  function navigate(next: View) {
    setView(next)
    window.location.hash = `/${next}`
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  function updateComposer(patch: Partial<ComposerState>) {
    setComposer((previous) => ({ ...previous, ...patch }))
    if (formError) setFormError('')
  }

  function persistHistory(next: ReadingRecord[]): boolean {
    if (historyBlocked) {
      setToast('现有本地卦记无法安全读取。为避免覆盖原数据，本次未写入。')
      return false
    }
    const result = saveHistory(next)
    if (!result.ok) {
      setHistoryError(result.error)
      setToast(result.error)
      return false
    }
    setRecords(next)
    setHistoryError(null)
    return true
  }

  function handleCast() {
    setFormError('')
    try {
      const input: CastInput = {
        method: composer.method,
        question: composer.question,
        at: composer.at,
        dayBoundary: composer.dayBoundary,
      }
      if (composer.method === 'numbers') input.numbers = [Number(composer.first), Number(composer.second)]
      if (composer.method === 'characters') input.characters = composer.characters
      if (composer.method === 'random' && composer.seed.trim()) input.seed = Number(composer.seed)
      const cast = createCast(input)
      const interpretation = interpretQuestion(cast, composer.academicStage === 'auto' ? {} : { academicStage: composer.academicStage })
      const record: ReadingRecord = {
        id: createRecordId(),
        version: 2,
        createdAt: new Date().toISOString(),
        cast,
        interpretation,
        note: '',
        bookmarked: false,
        followUps: [],
      }
      focusResult.current = true
      setCurrent(record)
      setView('ask')
      window.location.hash = '/ask'
    } catch (error) {
      setFormError(error instanceof Error ? error.message : '起卦失败，请检查输入。')
    }
  }

  function handleSave() {
    if (!current || records.some((record) => record.id === current.id)) return
    const next = [current, ...records].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    if (persistHistory(next)) {
      clearDraft()
      setToast('已存入本机卦记。可以在“我的卦记”中查看与复盘。')
    }
  }

  function handleCurrentBookmark() {
    if (!current) return
    const updated = { ...current, bookmarked: !current.bookmarked }
    if (records.some((record) => record.id === current.id)) {
      const next = records.map((record) => record.id === current.id ? updated : record)
      if (!persistHistory(next)) return
    }
    setCurrent(updated)
    setToast(updated.bookmarked ? '已收藏这一卦。' : '已取消收藏。')
  }

  function handleNoteChange(note: string) {
    if (!current) return
    const updated = { ...current, note }
    setCurrent(updated)
    if (records.some((record) => record.id === current.id)) {
      const next = records.map((record) => record.id === current.id ? updated : record)
      persistHistory(next)
    }
  }

  function handleFollowUp(question: string): string {
    if (!current) throw new Error('请先完成起卦。')
    const answer = answerFollowUp(current, question)
    const followUp: FollowUp = { id: createRecordId(), question: question.trim(), answer, createdAt: new Date().toISOString() }
    const updated = { ...current, followUps: [...current.followUps, followUp] }
    setCurrent(updated)
    if (records.some((record) => record.id === current.id)) {
      const next = records.map((record) => record.id === current.id ? updated : record)
      if (!persistHistory(next)) setToast('追问已回答，但本次本地保存失败。')
    }
    return answer
  }

  function handleCopy() {
    if (!current) return
    const text = [
      `观象 · 古梅花易数`,
      `所问：${current.cast.question}`,
      `本卦：${current.cast.original.fullName}；第${current.cast.movingLine}爻动；变卦：${current.cast.changed.fullName}`,
      `直接结论：${current.interpretation.headline}`,
      current.interpretation.directAnswer,
      `可以怎么做：\n${current.interpretation.action.map((action, index) => `${index + 1}. ${action}`).join('\n')}`,
      `边界：${current.interpretation.boundary}`,
    ].join('\n\n')
    const fallback = () => {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      textarea.remove()
      if (!ok) throw new Error('浏览器未允许复制。')
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => setToast('解析已复制。')).catch(() => { try { fallback(); setToast('解析已复制。') } catch (error) { setToast(error instanceof Error ? error.message : '复制失败。') } })
    } else {
      try { fallback(); setToast('解析已复制。') } catch (error) { setToast(error instanceof Error ? error.message : '复制失败。') }
    }
  }

  function openHistoryRecord(record: ReadingRecord) {
    focusResult.current = true
    setCurrent(record)
    const input = record.cast.input
    setComposer({
      ...createComposerState(record.cast.question),
      method: input.method,
      at: input.at.slice(0, 16),
      first: input.numbers ? String(input.numbers[0]) : '',
      second: input.numbers ? String(input.numbers[1]) : '',
      characters: input.characters ?? '',
      seed: input.seed ? String(input.seed) : '',
      dayBoundary: input.dayBoundary ?? 'zi-change',
      academicStage: 'auto',
    })
    setFormError('')
    setView('ask')
    window.location.hash = '/ask'
  }

  function handleHistoryBookmark(id: string) {
    const next = records.map((record) => record.id === id ? { ...record, bookmarked: !record.bookmarked } : record)
    if (!persistHistory(next)) return
    if (current?.id === id) setCurrent((previous) => previous ? { ...previous, bookmarked: !previous.bookmarked } : previous)
  }

  function handleDelete(id: string) {
    const record = records.find((item) => item.id === id)
    if (!record) return
    if (!window.confirm(`删除这条本地卦记？\n\n${record.cast.question}\n\n此操作只影响当前浏览器中的这条记录。`)) return
    const next = records.filter((item) => item.id !== id)
    if (persistHistory(next)) setToast('这条卦记已删除。')
  }

  function handleExport() {
    try {
      const text = exportRecords(records)
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `观象卦记-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
      setToast('已生成本地备份文件。')
    } catch {
      setToast('导出失败，浏览器未能生成文件。')
    }
  }

  async function handleImport(file: File) {
    try {
      const text = await file.text()
      const result = importRecords(text)
      if (result.error) { setToast(result.error); return }
      const merged = [...records]
      let added = 0
      let skipped = 0
      for (const incoming of result.records) {
        const index = merged.findIndex((record) => record.id === incoming.id)
        if (index < 0) { merged.push(incoming); added += 1 }
        else if (JSON.stringify(merged[index]) === JSON.stringify(incoming)) skipped += 1
        else { setToast(`编号 ${incoming.id} 与现有记录内容不同，整批导入已取消。`); return }
      }
      merged.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      if (added > 0 && !persistHistory(merged)) return
      setToast(added > 0 ? `已导入 ${added} 条卦记${skipped ? `，跳过 ${skipped} 条相同记录` : ''}。` : '这些卦记都已存在，没有重复导入。')
    } catch (error) {
      setToast(error instanceof Error ? `导入失败：${error.message}` : '导入失败，无法读取这个文件。')
    }
  }

  const viewName = view === 'ask' ? '问事台' : view === 'history' ? '我的卦记' : '古法与说明'
  const todayLabel = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())
  const saved = !!current && records.some((record) => record.id === current.id)

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <aside className="sidebar">
        <div className="brand"><BrandMark /><div><strong>观象</strong><span>古梅花易数</span></div></div>
        <nav className="sidebar-nav" aria-label="主要导航">
          <button className={view === 'ask' ? 'is-active' : ''} onClick={() => navigate('ask')}><MessageCircle size={19} /> 问事台</button>
          <button className={view === 'history' ? 'is-active' : ''} onClick={() => navigate('history')}><History size={19} /> 我的卦记 <span>{records.length}</span></button>
          <button className={view === 'guide' ? 'is-active' : ''} onClick={() => navigate('guide')}><BookOpen size={19} /> 古法与说明</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-promise"><LockKeyhole size={19} /><strong>只存本机</strong><p>问题、卦记与复盘不会上传。新版不会覆盖旧版数据。</p></div>
          <a href="https://chenyanwen1218.github.io/guanmei/" target="_blank" rel="noreferrer">旧版观梅 <span>↗</span></a>
        </div>
      </aside>

      <main className="main-content" id="main-content">
        <header className="topbar">
          <div className="mobile-brand"><BrandMark /><strong>观象</strong></div>
          <div className="breadcrumb"><span>观象</span><i>/</i><strong>{viewName}</strong></div>
          <div className="topbar-right"><span>{todayLabel}</span><span className="local-status"><i /> 本地解读</span></div>
        </header>

        {historyError && <div className="storage-alert" role="alert"><ShieldAlert size={19} /><p>{historyError}</p></div>}

        {view === 'ask' && (
          <div className="ask-view">
            <header className="page-heading ask-heading">
              <div><span className="page-kicker">古梅花易数 · 日常问事</span><h1>今天，想问什么？</h1><p>把问题写具体，答案才会具体。先理解问题，再起卦，再看直接结论。</p></div>
              <div className="ask-flow" aria-label="问事流程"><span>写问题</span><i /><span>起卦</span><i /><span>直接解读</span></div>
            </header>
            <QuestionComposer value={composer} onChange={updateComposer} onCast={handleCast} error={formError} />
            {current && <ResultWorkspace record={current} saved={saved} onSave={handleSave} onBookmark={handleCurrentBookmark} onCopy={handleCopy} onNoteChange={handleNoteChange} onFollowUp={handleFollowUp} />}
          </div>
        )}
        {view === 'history' && <HistoryView records={records} onOpen={openHistoryRecord} onDelete={handleDelete} onBookmark={handleHistoryBookmark} onExport={handleExport} onImport={handleImport} onNew={() => navigate('ask')} />}
        {view === 'guide' && <GuideView onAsk={() => navigate('ask')} />}
      </main>

      <nav className="mobile-nav" aria-label="移动端主要导航">
        <button className={view === 'ask' ? 'is-active' : ''} onClick={() => navigate('ask')}><MessageCircle size={19} /><span>问事台</span></button>
        <button className={view === 'history' ? 'is-active' : ''} onClick={() => navigate('history')}><History size={19} /><span>卦记</span></button>
        <button className={view === 'guide' ? 'is-active' : ''} onClick={() => navigate('guide')}><BookOpen size={19} /><span>古法</span></button>
      </nav>

      {toast && <div className="toast" role="status"><CheckCircle2 size={18} /><span>{toast}</span><button onClick={() => setToast('')} aria-label="关闭提示"><X size={16} /></button></div>}
    </div>
  )
}
