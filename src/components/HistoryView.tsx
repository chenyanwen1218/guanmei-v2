import { useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Bookmark, Download, FileText, History, Plus, Search, Trash2, Upload } from 'lucide-react'
import type { ReadingRecord } from '../core/types'

interface Props {
  records: ReadingRecord[]
  onOpen: (record: ReadingRecord) => void
  onDelete: (id: string) => void
  onBookmark: (id: string) => void
  onExport: () => void
  onImport: (file: File) => void
  onNew: () => void
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export function HistoryView({ records, onOpen, onDelete, onBookmark, onExport, onImport, onNew }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'bookmarked'>('all')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const importRef = useRef<HTMLInputElement>(null)
  const bookmarkedCount = records.filter((record) => record.bookmarked).length
  const filtered = useMemo(() => records
    .filter((record) => filter === 'all' || record.bookmarked)
    .filter((record) => !query.trim() || `${record.cast.question} ${record.interpretation.directAnswer}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === 'newest' ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : Date.parse(a.createdAt) - Date.parse(b.createdAt)), [records, query, filter, sort])

  return (
    <section className="history-view">
      <header className="page-heading">
        <div><span className="page-kicker">本机卦记</span><h1>每次问事，都留下真实记录</h1><p>这里只保存你主动存入的问题、解析、收藏与复盘，不生成预测准确率。</p></div>
        <button className="primary-button" onClick={onNew}><Plus size={17} /> 新的问事</button>
      </header>

      <div className="history-toolbar surface-card">
        <div className="history-stats"><span><strong>{records.length}</strong> 条卦记</span><span><strong>{bookmarkedCount}</strong> 条收藏</span></div>
        <div className="history-tools">
          <label className="search-field"><Search size={17} /><span className="sr-only">搜索卦记</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索问题或解析" /></label>
          <div className="segmented-control" aria-label="筛选卦记"><button className={filter === 'all' ? 'is-selected' : ''} onClick={() => setFilter('all')}>全部</button><button className={filter === 'bookmarked' ? 'is-selected' : ''} onClick={() => setFilter('bookmarked')}>已收藏</button></div>
          <select aria-label="卦记排序" value={sort} onChange={(event) => setSort(event.target.value as 'newest' | 'oldest')}><option value="newest">最新优先</option><option value="oldest">最早优先</option></select>
        </div>
      </div>

      <div className="history-file-actions">
        <p><FileText size={15} /> 导入会先校验全部记录，遇到冲突不会部分写入。</p>
        <div><button className="secondary-button" onClick={onExport} disabled={records.length === 0} title={records.length === 0 ? '暂无可导出的卦记' : '导出全部本地卦记'}><Download size={16} /> 导出备份</button><button className="secondary-button" onClick={() => importRef.current?.click()}><Upload size={16} /> 导入卦记</button><input ref={importRef} type="file" accept="application/json,.json" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) onImport(file); event.target.value = '' }} /></div>
      </div>

      {records.length === 0 ? (
        <div className="empty-history surface-card"><span className="empty-icon"><History size={30} /></span><h2>还没有本地卦记</h2><p>完成一次问事后，可以把问题、直接解析与复盘保存在这里。旧版观梅的记录仍保留在旧站，不会被自动迁移或覆盖。</p><button className="primary-button" onClick={onNew}>开始第一次问事 <ArrowUpRight size={17} /></button></div>
      ) : filtered.length === 0 ? (
        <div className="empty-history surface-card"><span className="empty-icon"><Search size={27} /></span><h2>没有符合条件的卦记</h2><p>换一个关键词，或切回全部记录。</p><button className="secondary-button" onClick={() => { setQuery(''); setFilter('all') }}>清除筛选</button></div>
      ) : (
        <div className="history-list">
          {filtered.map((record) => (
            <article className="history-record surface-card" key={record.id}>
              <div className="history-hexagram"><span>{record.cast.original.symbol}</span><small>{record.cast.original.name} → {record.cast.changed.name}</small></div>
              <div className="history-record-copy">
                <div className="history-record-meta"><time dateTime={record.createdAt}>{formatDate(record.createdAt)}</time><span>{record.interpretation.verdictLabel}</span>{record.note && <span>已有复盘</span>}</div>
                <h2>{record.cast.question}</h2>
                <p>{record.interpretation.directAnswer}</p>
              </div>
              <div className="history-record-actions">
                <button className={`icon-button ${record.bookmarked ? 'is-active' : ''}`} onClick={() => onBookmark(record.id)} aria-label={`${record.bookmarked ? '取消收藏' : '收藏'}：${record.cast.question}`} title={record.bookmarked ? '取消收藏' : '收藏'}><Bookmark size={17} fill={record.bookmarked ? 'currentColor' : 'none'} /></button>
                <button className="icon-button danger-button" onClick={() => onDelete(record.id)} aria-label={`删除：${record.cast.question}`} title="删除卦记"><Trash2 size={17} /></button>
                <button className="secondary-button" onClick={() => onOpen(record)}>查看解析 <ArrowUpRight size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
