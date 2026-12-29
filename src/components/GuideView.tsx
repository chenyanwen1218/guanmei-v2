import { ArrowRight, BookOpen, CheckCircle2, CircleHelp, ExternalLink, FileCheck2, LockKeyhole, ScrollText, ShieldCheck } from 'lucide-react'

interface Props { onAsk: () => void }

export function GuideView({ onAsk }: Props) {
  return (
    <section className="guide-view">
      <header className="page-heading guide-heading">
        <div><span className="page-kicker">规则与边界</span><h1>古法怎么用，结果怎么看</h1><p>计算可以复核，解读有来源，边界说在前面。观象把这三件事分开处理。</p></div>
        <button className="primary-button" onClick={onAsk}>去问一件事 <ArrowRight size={17} /></button>
      </header>

      <div className="guide-layout">
        <div className="guide-main">
          <section className="surface-card guide-section">
            <div className="section-title"><ScrollText size={20} /><h2>一卦是怎样形成的</h2></div>
            <div className="reading-chain">
              <div><span>写问题</span><p>确定对象、事项与时间范围，先理解问题。</p></div>
              <ArrowRight size={18} />
              <div><span>取数与成卦</span><p>依选定方式取数，计算本卦、互卦、动爻与变卦。</p></div>
              <ArrowRight size={18} />
              <div><span>形成解读</span><p>把卦象、体用、动爻与原问题结合，而不是只复制卦辞。</p></div>
            </div>
            <p>同一个卦用于不同问题，答案不应相同。今天、明天与后天的问题，也会分别进入解析；睡醒与入睡则是两种不同的现实安排。</p>
          </section>

          <section className="surface-card guide-section">
            <div className="section-title"><BookOpen size={20} /><h2>古法与本版约定</h2></div>
            <div className="rules-table">
              <div><strong>先天卦数</strong><p>乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。取余为零时按八计算。</p></div>
              <div><strong>体用</strong><p>体用取自本卦。动爻在下卦，则下为用、上为体；动爻在上卦，则上为用、下为体。</p></div>
              <div><strong>互卦与变卦</strong><p>本卦二三四爻为下互，三四五爻为上互。动爻单独阴阳变化，形成变卦。</p></div>
              <div><strong>余六</strong><p>先天起卦余六表示上爻单独变化，不表示六爻全部一起变动。</p></div>
              <div><strong>月令</strong><p>以体卦五行对照月令，查旺、相、休、囚、死。该查表在应用中标为本版约定。</p></div>
              <div><strong>四种起卦</strong><p>时间、两数、汉字笔画与随机种子都可查看取数过程。汉字分法、随机起卦等现代约定不冒充唯一古法。</p></div>
            </div>
          </section>

          <section className="surface-card guide-section">
            <div className="section-title"><CircleHelp size={20} /><h2>结果能回答什么，不能保证什么</h2></div>
            <div className="boundary-columns">
              <div><h3>可以用于</h3><ul><li>从传统象意观察当前处境与变化。</li><li>整理问题、条件、行动与风险。</li><li>记录事情真实发展，供之后复盘。</li></ul></div>
              <div><h3>不能代替</h3><ul><li>可靠的精确钟表时刻或具体分数。</li><li>医学诊断、治疗、法律或投资意见。</li><li>现实中的选择、努力、信息核验与责任。</li></ul></div>
            </div>
            <div className="guide-safety-note"><ShieldCheck size={21} /><div><strong>安全问题优先于占卜</strong><p>自伤危机与紧急健康信号会暂停普通卦象建议，优先提供现实求助方向。一般身体问题也不会由卦象诊断疾病。</p></div></div>
          </section>
        </div>

        <aside className="guide-aside">
          <section className="surface-card privacy-card">
            <LockKeyhole size={23} />
            <h2>问题只留在这台设备</h2>
            <p>观象使用浏览器本地存储保存草稿与卦记。没有账号，不调用外部 AI，也不会把你的问题上传。</p>
            <p>新版使用独立的 <code>guanxiang-v2:</code> 存储前缀，不读取、覆盖或删除旧版观梅的数据。</p>
          </section>
          <section className="surface-card sources-card">
            <FileCheck2 size={22} />
            <h2>资料与来源</h2>
            <p>六十四卦白话卦辞与爻辞来自 MIT 许可的数据包，标为白话释义，不冒充文言经文。</p>
            <p>汉字笔画参考 Make Me a Hanzi 数据，许可证随项目保留。</p>
            <a href="./third-party-notices.txt" target="_blank" rel="noreferrer">查看第三方许可 <ExternalLink size={14} /></a>
            <a href="https://github.com/chenyanwen1218/guanmei" target="_blank" rel="noreferrer">打开旧版观梅 <ExternalLink size={14} /></a>
          </section>
          <section className="guide-promise">
            <CheckCircle2 size={20} />
            <p>“准”首先落实为历法、取数、卦序与计算过程可核对，不承诺现实事件一定按卦象发生。</p>
          </section>
        </aside>
      </div>
    </section>
  )
}
