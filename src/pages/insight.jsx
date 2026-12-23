import React, { useState } from 'react';
import { Eye, Info, ShieldCheck } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Back, Eyebrow, Chip, TrendBadge, EventRow, SwipeableEventRow, EvidenceDrawer, Mascot } from '../ui.jsx';
import { PATTERN_STATUS, RC_TYPES, CANONICAL_TYPES } from '../ai/ontology.js';
import { WEIGHT_LABEL } from '../services/weighting.js';
import { stickerFile } from '../data/stickers.js';

/* ---------------- P06 AI Insight（观察/推断分离 + 证据抽屉） ---------------- */
export function InsightPage({ go, session }) {
  const { dispatch } = useStore();
  const rec = session.lastRecord;
  const [reflection, setReflection] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  if (!rec) {
    return (
      <div>
        <Back go={go} />
        <div className="empty-state">
          <p>暂无新的分析结果</p>
          <button className="btn-secondary" onClick={() => go('record')}>去记录一条</button>
        </div>
      </div>
    );
  }
  const { event, analysis, recall, pattern, realityCheck } = rec;
  const protective = (analysis.behaviorSignals || []).filter(s => s.polarity === 'protective');
  return (
    <div>
      <Back go={go} />
      <Mascot state={realityCheck ? 'wow' : 'happy'} size={84} breathing className="insight-mascot" />
      {realityCheck && (
        <button className="rc-banner" onClick={() => go('reality', { rcId: realityCheck.id })}>
          <span className="rc-banner-dot" />
          <span>本次描述与历史记录存在差异，值得回看</span>
        </button>
      )}
      <div className="card">
        <small>{event.date} 的记录</small>
        <p className="card-text">{event.rawText || event.title}</p>
        {event.compressed && (
          <p className="feedback-note">已按你的选择简化保存：时间、摘要与标签保留，仍作为结构化证据参与模式分析。</p>
        )}
        {event.attachmentThumb && <img className="thumb-preview" src={event.attachmentThumb} alt="记录附件" />}
        {event.sticker && (
          <img className="card-sticker" src={`${import.meta.env.BASE_URL}stickers/${stickerFile(event.sticker)}`} alt="表情贴纸" />
        )}
        <div className="chips">
          <Chip>{event.topic}</Chip>
          {(event.emotion || []).map(em => <Chip key={em} rose>{em}</Chip>)}
        </div>
      </div>
      <div className="twocol">
        <div className="card stat">
          <small>这次</small><b>{recall.thisMonth}次</b><span>本月同类型</span>
        </div>
        <div className="card stat lavender">
          <small>历史</small><b>{recall.count}次</b><span>同类型累计</span>
        </div>
      </div>

      {/* 观察事实（与推断严格分离） */}
      <Eyebrow>观察事实</Eyebrow>
      <div className="card">
        {(analysis.observedFacts || []).map((f, i) => (
          <div className="fact-row" key={i}>
            <span className="fact-tag observed">观察</span>
            <p>{f.text}</p>
          </div>
        ))}
      </div>

      {/* 行为信号 */}
      {(analysis.behaviorSignals || []).length > 0 && (
        <>
          <Eyebrow>行为信号</Eyebrow>
          <div className="chips">
            {analysis.behaviorSignals.map(s => (
              <Chip key={s.canonicalType} amber={s.polarity === 'risk'}>{s.label}</Chip>
            ))}
          </div>
        </>
      )}

      {/* 推断（对冲措辞，明确标注） */}
      {(analysis.inferences || []).length > 0 && (
        <>
          <Eyebrow>推断（非事实）</Eyebrow>
          <div className="card">
            {analysis.inferences.map((f, i) => (
              <div className="fact-row" key={i}>
                <span className="fact-tag inferred">推断</span>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 保护性信号 */}
      {protective.length > 0 && (
        <>
          <Eyebrow>保护性信号</Eyebrow>
          <div className="card protective-card">
            <ShieldCheck size={15} />
            <p>{protective.map(s => s.label).join('、')} —— 本次记录中包含积极信号。</p>
          </div>
        </>
      )}

      <Eyebrow>历史证据</Eyebrow>
      <div className="card list-card">
        {recall.related.length === 0
          ? <p className="empty-line">暂未形成稳定模式</p>
          : recall.related.slice(0, 3).map(e => (
            <EventRow key={e.id} event={e} onClick={() => go('event', { eventId: e.id })} />
          ))}
      </div>
      {recall.related.length > 0 && (
        <button className="btn-secondary" onClick={() => setDrawerOpen(true)}>查看全部证据</button>
      )}
      {pattern ? (
        <button className="pattern-row" onClick={() => go('pattern', { patternId: pattern.id })}>
          <Chip>{pattern.topic}</Chip>
          <span className="pattern-meta">第 {pattern.occurrenceCount} 次 · {PATTERN_STATUS[pattern.status]}</span>
          <TrendBadge trend={pattern.trend} />
        </button>
      ) : (
        <p className="empty-line">同类型记录不足 3 次，暂未形成稳定模式</p>
      )}
      <div className="ai-card static">
        <p>你觉得这种情况正在改变吗？</p>
        <div className="chips selectable">
          {['是的，有改善', '没有变化', '更严重了'].map(opt => (
            <button key={opt}
              className={`chip-option${reflection === opt ? ' active' : ''}`}
              onClick={() => {
                setReflection(opt);
                dispatch({ type: 'UPDATE_EVENT', payload: { id: event.id, reflection: opt } });
              }}>{opt}</button>
          ))}
        </div>
        {reflection && <p className="feedback-note">已记录你的判断，将用于修正模式趋势。</p>}
      </div>
      <p className="uncertainty">不确定性：单次记录不构成模式，以上推断将随持续记录修正。</p>
      {drawerOpen && (
        <EvidenceDrawer
          title="历史证据"
          events={recall.related}
          onClose={() => setDrawerOpen(false)}
          onOpen={e => { setDrawerOpen(false); go('event', { eventId: e.id }); }}
        />
      )}
    </div>
  );
}

/* ---------------- P07 Timeline ---------------- */
// 主题筛选从本体库派生（单一事实源），末尾追加未匹配回退主题「其他」
const TOPICS = ['全部', ...new Set(Object.values(CANONICAL_TYPES).map(d => d.topic)), '其他'];

export function TimelinePage({ go }) {
  const { state, dispatch } = useStore();
  const [filter, setFilter] = useState('全部');
  const events = state.events
    .filter(e => filter === '全部' || e.topic === filter)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const byYear = events.reduce((acc, e) => {
    const y = e.date.slice(0, 4);
    (acc[y] = acc[y] || []).push(e);
    return acc;
  }, {});
  return (
    <div>
      <h1 className="h1">时间线</h1>
      <div className="chips selectable scroll-x">
        {TOPICS.map(t => (
          <button key={t} className={`chip-option${filter === t ? ' active' : ''}`} onClick={() => setFilter(t)}>{t}</button>
        ))}
      </div>
      {Object.keys(byYear).sort().reverse().map(year => (
        <div key={year}>
          <h2 className="h2 year">{year}年</h2>
          <div className="card list-card">
            {byYear[year].map(e => (
              <SwipeableEventRow key={e.id} event={e}
                badge={e.rcId ? <span className="rc-badge">RC</span> : e.edited ? <span className="edited-badge">已编辑</span> : null}
                onClick={() => go('event', { eventId: e.id })}
                onDelete={() => dispatch({ type: 'DELETE_EVENT', payload: e.id })} />
            ))}
          </div>
        </div>
      ))}
      {events.length === 0 && <p className="empty-line">该主题下暂无记录</p>}
      <Eyebrow>模式</Eyebrow>
      <div className="pattern-list">
        {state.patterns.map(p => (
          <button key={p.id} className="card pattern-item" onClick={() => go('pattern', { patternId: p.id })}>
            <div className="pattern-item-top">
              <Chip>{p.topic}</Chip>
              <span className="pattern-title">{p.title}</span>
              <TrendBadge trend={p.trend} />
            </div>
            <small>{p.occurrenceCount} 次 · {p.duration} · 置信度 {Math.round(p.confidence * 100)}% · {PATTERN_STATUS[p.status]}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- P07a Event Detail（内容回溯） ---------------- */
export function EventDetailPage({ go, params }) {
  const { state, dispatch } = useStore();
  const event = state.events.find(e => e.id === params.eventId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [showWarn, setShowWarn] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!event) return <div><Back go={go} to="timeline" /><p className="empty-line">记录不存在</p></div>;
  const rc = event.rcId ? state.realityChecks.find(r => r.id === event.rcId) : null;
  const hasDetail = Boolean(event.rawText);

  const confirmEdit = () => {
    setShowWarn(false);
    setDraft(event.rawText || event.title);
    setEditing(true);
    setSaved(false);
  };
  const save = () => {
    const clean = draft.trim();
    if (!clean) return;
    dispatch({
      type: 'EDIT_EVENT',
      payload: { id: event.id, rawText: clean, title: clean.length > 16 ? clean.slice(0, 16) + '…' : clean },
    });
    setEditing(false);
    setSaved(true);
  };

  return (
    <div>
      <Back go={go} to="timeline" label="返回时间线" />
      <div className="chips">
        <Chip>{event.topic}</Chip>
        {(event.emotion || []).map(em => <Chip key={em} rose>{em}</Chip>)}
        {event.edited && <Chip amber>已编辑</Chip>}
        {event.sticker && (
          <img className="card-sticker" src={`${import.meta.env.BASE_URL}stickers/${stickerFile(event.sticker)}`} alt="表情贴纸" />
        )}
      </div>
      <h1 className="h1">{event.title}</h1>
      <p className="sub-text">
        {event.date} 的记录
        {event.contentWeight ? ` · 内容权重 ${WEIGHT_LABEL[event.contentWeight]}` : ''}
        {event.compressed ? ' · 已简化存储' : ''}
      </p>
      {rc && !rc.userAction && (
        <button className="rc-banner" onClick={() => go('reality', { rcId: rc.id })}>
          <span className="rc-banner-dot" />
          <span>这条记录有待处理的 Reality Check</span>
        </button>
      )}
      <div className="card">
        <small>{event.compressed ? '结构化摘要' : '完整记录'}</small>
        {editing ? (
          <textarea className="edit-box" value={draft} onChange={e => setDraft(e.target.value)} autoFocus />
        ) : (
          <p className="card-text">
            {hasDetail ? event.rawText : event.compressed
              ? '该记录的完整文本已按你的选择简化。时间、摘要与标签已保留，仍作为结构化证据参与模式分析。'
              : '（该记录当时仅保存了摘要，未记录详细内容）'}
          </p>
        )}
        {event.attachmentThumb && <img className="thumb-preview" src={event.attachmentThumb} alt="记录附件" />}
      </div>
      {saved && (
        <p className="feedback-note">已保存修改。相关模式的置信度已相应下调，后续分析将以新内容为准。</p>
      )}
      <div className="twocol">
        <button className="btn-secondary" disabled={event.compressed}
          onClick={() => (editing ? setEditing(false) : setShowWarn(true))}>
          {editing ? '取消编辑' : '重新编辑'}
        </button>
        <button className="btn-primary" disabled={!editing || !draft.trim()} onClick={save}>保存</button>
      </div>
      {event.compressed && (
        <p className="uncertainty">已简化的记录不再支持编辑原文，以避免覆盖你的原始选择。</p>
      )}
      {showWarn && (
        <div className="modal-mask" onClick={() => setShowWarn(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <h2 className="h2">修改历史记录前</h2>
            <p className="modal-text">
              记忆会随时间变得模糊。事后修改记录，可能无意中将当下的感受投射到过去，
              引入偏差并降低 AI 对长期模式判断的准确性。
            </p>
            <p className="modal-text">建议仅在记录存在明显事实错误时修改。</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowWarn(false)}>再想想</button>
              <button className="btn-primary" onClick={confirmEdit}>仍要编辑</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- P08 Pattern Detail（状态阶梯 + 矛盾保留 + 纠正历史） ---------------- */
export function PatternDetailPage({ go, params }) {
  const { state } = useStore();
  const pattern = state.patterns.find(p => p.id === params.patternId) || state.patterns[0];
  if (!pattern) return <div><Back go={go} to="timeline" /><p className="empty-line">暂无模式</p></div>;
  const evidence = pattern.eventIds
    .map(id => state.events.find(e => e.id === id))
    .filter(Boolean);
  const contradictions = (pattern.contradictoryEventIds || [])
    .map(id => state.events.find(e => e.id === id))
    .filter(Boolean);
  const pendingRC = state.realityChecks.find(rc => rc.relatedPatternId === pattern.id && !rc.userAction);
  const risk = (state.signals.risk || []).find(s => s.canonicalType === pattern.canonicalType);
  const statusLabel = PATTERN_STATUS[pattern.status] || pattern.status;
  return (
    <div>
      <Back go={go} to="timeline" />
      <div className="chips">
        <Chip>{pattern.topic}</Chip>
        <Chip amber={pattern.polarity === 'risk'}>{statusLabel}</Chip>
      </div>
      <h1 className="h1">{pattern.title}</h1>
      {(pattern.status === 'candidate_pattern' || pattern.status === 'recurring_candidate') && (
        <p className="candidate-note">
          {pattern.status === 'candidate_pattern'
            ? `候选模式：同类型已出现 ${pattern.occurrenceCount} 次。3 次是"值得深入观察"的阈值，不代表事实真值。`
            : `复现候选：同类型已出现 ${pattern.occurrenceCount} 次，达到 3 次才会形成候选模式。`}
        </p>
      )}
      <div className="threecol">
        <div className="card stat"><b>{pattern.occurrenceCount}次</b><span>出现次数</span></div>
        <div className="card stat"><b>{pattern.duration}</b><span>持续时间</span></div>
        <div className="card stat"><b className="lavender-text">{Math.round(pattern.confidence * 100)}%</b><span>置信度</span></div>
      </div>
      <div className="card">
        <small>首次 {pattern.firstSeen} · 最近 {pattern.lastSeen}</small>
        <div className="conf-bar"><i style={{ width: `${Math.round(pattern.confidence * 100)}%` }} /></div>
      </div>
      <Eyebrow>证据记录</Eyebrow>
      <div className="stack">
        {evidence.length === 0
          ? <p className="empty-line">暂未形成稳定模式</p>
          : evidence.map(e => (
            <button className="card evidence-btn" key={e.id} onClick={() => go('event', { eventId: e.id })}>
              <p className="card-text-sm">{e.title}</p>
              <small>{e.date} · {(e.emotion || []).join('、')}{e.edited ? ' · 已编辑' : ''}</small>
            </button>
          ))}
      </div>
      {/* 矛盾记录：永不删除，与模式链接 */}
      {contradictions.length > 0 && (
        <>
          <Eyebrow>矛盾记录（已保留）</Eyebrow>
          <div className="stack">
            {contradictions.map(e => (
              <button className="card evidence-btn contradiction" key={e.id} onClick={() => go('event', { eventId: e.id })}>
                <p className="card-text-sm">{e.title}</p>
                <small>{e.date} · 与该模式存在差异，已计入置信度</small>
              </button>
            ))}
          </div>
        </>
      )}
      {/* 纠正历史 */}
      {(pattern.correctionHistory || []).length > 0 && (
        <>
          <Eyebrow>纠正历史</Eyebrow>
          <div className="card">
            {pattern.correctionHistory.map((c, i) => (
              <p className="card-text-sm" key={i}>{c.note} · {c.at.slice(0, 10)}</p>
            ))}
          </div>
        </>
      )}
      {pendingRC && (
        <button className="btn-primary" onClick={() => go('reality', { rcId: pendingRC.id })}>进入真实性校验</button>
      )}
      {risk && (
        <button className="btn-secondary" onClick={() => go('risk', { signalId: risk.id })}>查看风险洞察</button>
      )}
    </div>
  );
}

/* ---------------- P09 Reality Check（Confirm / Correct / Not Sure / Dismiss） ---------------- */
export function RealityCheckPage({ go, params }) {
  const { state, dispatch } = useStore();
  const rc = state.realityChecks.find(r => r.id === params.rcId)
    || state.realityChecks.find(r => !r.userAction);
  if (!rc) return <div><Back go={go} to="timeline" /><p className="empty-line">暂无待处理的 Reality Check</p></div>;
  const current = state.events.find(e => e.id === rc.currentEvidenceId);
  const historical = (rc.supportingEventIds || []).map(id => state.events.find(e => e.id === id)).filter(Boolean);
  const typeLabel = RC_TYPES[rc.triggerType] || '记录之间的差异';
  const respond = feedback => {
    dispatch({ type: 'RESOLVE_REALITY_CHECK', payload: { id: rc.id, feedback } });
    if (feedback !== 'confirmed') go('timeline');
  };
  return (
    <div>
      <Back go={go} to="timeline" />
      <div className="rc-card">
        <div className="rc-tag"><Eye size={12} /><span>Reality Check</span></div>
        <h2 className="h2">我注意到一个值得回看的地方</h2>
        <p className="rc-type">{typeLabel}</p>
      </div>
      <div className="twocol">
        <div className="card">
          <small>本次描述</small>
          <p className="card-text-sm">{current ? `“${current.rawText || current.title}”` : '—'}</p>
        </div>
        <div className="card lavender">
          <small>历史记录中</small>
          <p className="card-text-sm">{historical.length} 条相关记录</p>
        </div>
      </div>
      <div className="card list-card">
        {historical.map(e => <EventRow key={e.id} event={e} onClick={() => go('event', { eventId: e.id })} />)}
      </div>
      <p className="note">这不是判断，只是让你有机会重新看看。</p>
      {rc.userAction ? (
        <p className="feedback-note">{rc.resolutionNote || '已处理'}</p>
      ) : (
        <div className="stack">
          <button className="btn-secondary" onClick={() => respond('confirmed')}>查看相关记录（确认）</button>
          <button className="btn-secondary" onClick={() => respond('corrected')}>这不是我的意思（纠正）</button>
          <button className="btn-ghost" onClick={() => respond('unsure')}>暂不判断</button>
          <button className="btn-ghost muted" onClick={() => respond('dismissed')}>忽略这条提示</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- P10 Risk Insight（上下文信号 + 保护性因素） ---------------- */
const SEVERITY_LABEL = { high: '需要优先关注', medium: '值得关注', low: '观察中' };

export function RiskInsightPage({ go, params }) {
  const { state } = useStore();
  const signal = (state.signals.risk || []).find(s => s.id === params.signalId)
    || (state.signals.risk || [])[0];
  if (!signal) return <div><Back go={go} to="timeline" /><p className="empty-line">暂无风险洞察</p></div>;
  const evidence = signal.evidenceIds.map(id => state.events.find(e => e.id === id)).filter(Boolean);
  const protective = (state.signals.protective || []).slice(0, 2);
  return (
    <div>
      <Back go={go} to="timeline" />
      <div className={`risk-badge${signal.severity === 'high' ? ' high' : ''}`}>
        <span className="risk-dot" />{SEVERITY_LABEL[signal.severity]}
      </div>
      <h1 className="h1">{signal.label}</h1>
      <div className="disclaimer">
        <Info size={13} />
        <p>来自你的记录，不是诊断，也不对任何人的行为下定论。这些信息仅供你自己参考。</p>
      </div>
      <div className="stack">
        {evidence.map(e => (
          <button className="card evidence-btn" key={e.id} onClick={() => go('event', { eventId: e.id })}>
            <p className="card-text-sm">{e.title}</p>
            <small>{e.date} · {(e.emotion || []).join('、')}</small>
          </button>
        ))}
      </div>
      <div className="card">
        <div className="threecol plain">
          <div className="stat"><b>{signal.frequency}</b><span>频率</span></div>
          <div className="stat"><b>{signal.persistence}</b><span>持续</span></div>
          <div className="stat"><b className="amber-text">{signal.userImpact}</b><span>用户影响</span></div>
        </div>
        <p className="uncertainty">不确定性：{signal.uncertainty} · 置信度 {Math.round(signal.confidence * 100)}%</p>
      </div>
      {/* 保护性因素：风险永远与保护信号并置 */}
      {protective.length > 0 && (
        <>
          <Eyebrow>同时观察到的保护性因素</Eyebrow>
          <div className="stack">
            {protective.map(p => (
              <div className="card protective-card" key={p.id}>
                <ShieldCheck size={15} />
                <p>{p.label} · {p.evidenceCount} 次记录</p>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="stack">
        <button className="btn-secondary" onClick={() => go('timeline')}>查看原始记录</button>
        <button className="btn-primary">需要支持资源</button>
      </div>
    </div>
  );
}
