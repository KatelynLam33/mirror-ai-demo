import React, { useState } from 'react';
import { Download, Trash2, Brain, Shield, Video, Info, ChevronRight, ChevronLeft, ShieldCheck, Archive } from 'lucide-react';
import { useStore } from '../store.jsx';
import { Back, Eyebrow, Chip, TrendBadge, AICard, DataReviewModal, EvidenceDrawer } from '../ui.jsx';
import { PATTERN_STATUS, DOMAIN_META } from '../ai/ontology.js';
import { domainsOfTopic } from '../services/ontology.js';
import { lowWeightEligible } from '../services/weighting.js';
import { stickerFile } from '../data/stickers.js';

/* 关系状态雷达图（Ahead 情绪画像：图表概览 + 卡片解释） */
const TREND_SCORE = { 改善: .85, 稳定: .6, 上升: .4, 关注: .2 };
function RadarChart({ dims }) {
  const n = dims.length;
  const cx = 130, cy = 118, R = 76;
  const pt = (i, r) => {
    const a = (-90 + (360 / n) * i) * Math.PI / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const points = dims.map((d, i) => {
    const s = Math.max(.15, Math.min(1, TREND_SCORE[d.value] ?? .5));
    const [x, y] = pt(i, R * s);
    return { ...d, s, x, y };
  });
  return (
    <div className="radar-wrap">
      <svg className="radar-svg" viewBox="0 0 260 236" role="img" aria-label="关系状态雷达图">
        {[.25, .5, .75, 1].map(r => (
          <polygon key={r} className="radar-ring" points={dims.map((_, i) => pt(i, R * r).join(',')).join(' ')} />
        ))}
        {dims.map((_, i) => {
          const [x, y] = pt(i, R);
          return <line key={i} className="radar-axis" x1={cx} y1={cy} x2={x} y2={y} />;
        })}
        <polygon className="radar-area" points={points.map(p => `${p.x},${p.y}`).join(' ')} />
        {points.map((p, i) => <circle key={i} className="radar-dot" cx={p.x} cy={p.y} r={3.5} />)}
        {points.map((p, i) => {
          const [lx, ly] = pt(i, R + 18);
          return <text key={i} className="radar-label" x={lx} y={ly + 3}>{p.dimension}</text>;
        })}
      </svg>
      <div className="radar-legend">
        {points.map(p => (
          <Chip key={p.dimension} hue={p.s >= .7 ? 'green' : p.s <= .3 ? 'red' : 'amber'}>
            {p.dimension} · {p.value}
          </Chip>
        ))}
      </div>
    </div>
  );
}

const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/* 月历：点日期回溯当天日记；有记录的日期贴表情贴纸 */
function MonthCalendar({ ym, eventsByDate, selectedDay, onPick }) {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const startPad = (first.getDay() + 6) % 7; // 周一起始
  const daysInMonth = new Date(y, m, 0).getDate();
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return (
    <div>
      <div className="cal-week">
        {['一', '二', '三', '四', '五', '六', '日'].map(w => <span key={w}>{w}</span>)}
      </div>
      <div className="cal-grid">
        {cells.map((d, i) => {
          if (d === null) return <span key={`p${i}`} className="cal-cell empty" />;
          const ds = `${ym}-${String(d).padStart(2, '0')}`;
          const evts = eventsByDate[ds] || [];
          const withSticker = evts.find(e => e.sticker);
          return (
            <button
              key={d}
              className={`cal-cell${evts.length ? ' has' : ''}${ds === todayStr ? ' today' : ''}${ds === selectedDay ? ' sel' : ''}`}
              aria-label={`${ds}${evts.length ? `，${evts.length} 条记录` : ''}`}
              onClick={() => onPick(ds, evts)}
            >
              <span className="cal-num">{d}</span>
              {withSticker
                ? <img className="cal-sticker" src={`${import.meta.env.BASE_URL}stickers/${stickerFile(withSticker.sticker)}`} alt="表情贴纸" />
                : evts.length ? <span className="cal-dot" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- P11 Report ---------------- */
export function ReportPage({ go }) {
  const { state } = useStore();
  const [period, setPeriod] = useState('月度');
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  // 日历：默认定位到最新一条记录的月份
  const latestMonth = state.events.length
    ? state.events.reduce((a, b) => (b.date > a.date ? b : a)).date.slice(0, 7)
    : todayStr.slice(0, 7);
  const [month, setMonth] = useState(latestMonth);
  const [dayOpen, setDayOpen] = useState(null); // { date, events }
  // date -> events（同天按记录时间倒序，便于取最新贴纸）
  const eventsByDate = {};
  [...state.events]
    .sort((a, b) => String(b.createdAt || b.date).localeCompare(String(a.createdAt || a.date)))
    .forEach(e => { (eventsByDate[e.date] = eventsByDate[e.date] || []).push(e); });
  const monthRecordDays = Object.keys(eventsByDate).filter(d => d.startsWith(month)).length;

  const topics = {};
  state.events.forEach(e => { topics[e.topic] = (topics[e.topic] || 0) + 1; });
  const emotions = new Set(state.events.flatMap(e => e.emotion || []));
  const protectiveCount = (state.signals.protective || []).length;
  const topRisk = (state.signals.risk || [])[0];
  // 主题趋势：从引擎推导的 patterns 按主题聚合（关注 > 上升 > 改善 > 稳定），无模式主题回退「稳定」；
  // 排序：趋势权重降序，同权重按记录次数降序
  const TREND_RANK = { 关注: 4, 上升: 3, 改善: 2, 稳定: 1 };
  const topicTrend = {};
  state.patterns.forEach(p => {
    const cur = topicTrend[p.topic];
    if (!cur || (TREND_RANK[p.trend] ?? 1) > (TREND_RANK[cur] ?? 1)) topicTrend[p.topic] = p.trend;
  });
  const topicRows = Object.entries(topics)
    .map(([t, n]) => ({ topic: t, count: n, trend: topicTrend[t] || '稳定' }))
    .sort((a, b) => (TREND_RANK[b.trend] - TREND_RANK[a.trend]) || (b.count - a.count));
  return (
    <div>
      <h1 className="h1">关系报告</h1>
      <div className="seg">
        {['月度', '季度', '年度'].map(p => (
          <button key={p} className={period === p ? 'active' : ''}
            onClick={() => (p === '年度' ? go('year') : setPeriod(p))}>{p}</button>
        ))}
      </div>
      {period === '月度' && (
        <div className="card cal-card">
          <div className="cal-head">
            <button aria-label="上个月" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18} /></button>
            <span className="cal-title">{month.replace('-', '年')}月</span>
            <button aria-label="下个月" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18} /></button>
          </div>
          <MonthCalendar
            ym={month}
            eventsByDate={eventsByDate}
            selectedDay={dayOpen ? dayOpen.date : null}
            onPick={(date, events) => setDayOpen({ date, events })}
          />
          <p className="cal-hint">本月 {monthRecordDays} 天有记录 · 点击日期查看当天日记</p>
        </div>
      )}
      <Eyebrow>主题趋势</Eyebrow>
      <div className="statstrip">
        <div className="stat-mini"><b>{state.events.length}</b><span>记录次数</span></div>
        <div className="stat-mini"><b>{Object.keys(topics).length}</b><span>涉及主题</span></div>
        <div className="stat-mini"><b className="green-text">{protectiveCount}</b><span>保护信号</span></div>
        <div className="stat-mini"><b className="lavender-text">{state.patterns.length}</b><span>模式数量</span></div>
      </div>
      <div className="card list-card">
        {topicRows.map(({ topic: t, count: n, trend }) => {
          const domainLabels = domainsOfTopic(t).map(d => DOMAIN_META[d].label).join('、');
          return (
            <div className="trend-row" key={t}>
              <Chip>{t}</Chip>
              <span className="trend-count">{n} 次记录{domainLabels ? ` · ${domainLabels}` : ''}</span>
              <TrendBadge trend={trend} />
            </div>
          );
        })}
      </div>
      <Eyebrow>关系状态</Eyebrow>
      {(state.relationshipState || []).length >= 3 && (
        <div className="card">
          <RadarChart dims={state.relationshipState.map(({ dimension, value }) => ({ dimension, value }))} />
        </div>
      )}
      <div className="card list-card">
        {(state.relationshipState || []).map(({ dimension, value, count }) => (
          <div className="trend-row" key={dimension}>
            <span className="trend-count state-label">{dimension}</span>
            <span className="trend-sub">{count} 次记录</span>
            <TrendBadge trend={value} />
          </div>
        ))}
      </div>
      {topRisk && (
        <button className="btn-secondary risk-entry" onClick={() => go('risk', { signalId: topRisk.id })}>
          查看风险洞察
        </button>
      )}
      <AICard onClick={() => go('year')} linkText="查看年度回顾 →">
        本月“陪伴”类事件有改善迹象：最近一次冲突后出现了道歉与主动补救行为，这类保护性信号已被记录。
      </AICard>
      {dayOpen && (
        <EvidenceDrawer
          title={`${dayOpen.date.replace(/-/g, '.')} · ${dayOpen.events.length} 条日记记录`}
          events={dayOpen.events}
          emptyText="这一天还没有日记记录"
          onClose={() => setDayOpen(null)}
          onOpen={e => { setDayOpen(null); go('event', { eventId: e.id }); }}
        />
      )}
    </div>
  );
}

/* ---------------- P12 Year Review ---------------- */
const BARS = [20, 8, 24, 6, 32, 10, 28, 30, 12, 36, 14, 42];
const BAR_LABELS = ['9', '10', '11', '12', '1', '2', '3', '4', '5', '6', '7', '8'];

export function YearReviewPage({ go }) {
  const { state } = useStore();
  const protective = state.signals.protective || [];
  const edited = state.events.filter(e => e.edited);
  const resolvedRC = state.realityChecks.filter(rc => rc.userAction);
  return (
    <div>
      <Back go={go} to="report" />
      <div className="card center-card">
        <small>年度回顾</small>
        <h2 className="year-title">2025年9月 — 2026年8月</h2>
        <span className="sub-text">共 {state.events.length} 条记录 · {state.patterns.length} 个模式 · {state.relationship.observedDays} 天</span>
      </div>
      <div className="card">
        <Eyebrow>记录频率</Eyebrow>
        <div className="bars">
          {BARS.map((h, i) => (
            <div className="bar-col" key={i}>
              <i style={{ height: h, opacity: 0.25 + (h / 42) * 0.55 }} />
              <small>{BAR_LABELS[i]}</small>
            </div>
          ))}
        </div>
      </div>
      <Eyebrow>模式演变</Eyebrow>
      <div className="stack">
        {state.patterns.map(p => (
          <button className="card pattern-item" key={p.id} onClick={() => go('pattern', { patternId: p.id })}>
            <div className="pattern-item-top">
              <Chip>{p.topic}</Chip>
              <span className="pattern-title">{p.title}</span>
              <TrendBadge trend={p.trend} />
            </div>
            <small>{p.occurrenceCount} 次 · 置信度 {Math.round(p.confidence * 100)}% · {PATTERN_STATUS[p.status]}</small>
          </button>
        ))}
      </div>
      {/* 保护性模式 */}
      {protective.length > 0 && (
        <>
          <Eyebrow>保护性模式</Eyebrow>
          <div className="stack">
            {protective.map(s => (
              <div className="card protective-card" key={s.id}>
                <ShieldCheck size={15} />
                <p>{s.label} · {s.evidenceCount} 次记录 · 首次出现于 {s.persistence}前</p>
              </div>
            ))}
          </div>
        </>
      )}
      {/* 矛盾与核查 */}
      <Eyebrow>矛盾与核查</Eyebrow>
      <div className="card list-card">
        <div className="trend-row">
          <span className="trend-count state-label">Reality Check 触发</span>
          <span className="trend-count">{state.realityChecks.length} 次</span>
        </div>
        <div className="trend-row">
          <span className="trend-count state-label">已处理</span>
          <span className="trend-count">{resolvedRC.length} 次</span>
        </div>
      </div>
      {/* 记忆修正 */}
      {edited.length > 0 && (
        <>
          <Eyebrow>记忆修正</Eyebrow>
          <div className="card list-card">
            {edited.map(e => (
              <div className="trend-row" key={e.id}>
                <span className="trend-count state-label">{e.title}</span>
                <span className="edited-badge">已编辑</span>
              </div>
            ))}
          </div>
        </>
      )}
      <Eyebrow>你在这一年的变化</Eyebrow>
      <div className="ai-card static">
        <p>1. 你对“临时改变计划”的情绪反应从愤怒逐渐转为平静的失望，表明你在这方面建立了更多的自我认知。</p>
        <p>2. 当冲突后的“沉默期”拉长时，你开始主动记录而非等待，记录频率在这些时期明显上升。</p>
      </div>
      <button className="btn-primary" onClick={() => go('timeline')}>回看证据</button>
    </div>
  );
}

/* ---------------- P13 Me & Privacy ---------------- */
export function MePage({ go }) {
  const { state, dispatch } = useStore();
  const [screenshotProtect, setScreenshotProtect] = useState(true);
  const [recordAlert, setRecordAlert] = useState(true);
  const [showMemory, setShowMemory] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const reviewEligible = lowWeightEligible(state.events);
  const reviewStatus = state.dataReview;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mirror-ai-export.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const deleteAll = () => {
    if (window.confirm('确定删除所有数据？此操作不可恢复。')) {
      dispatch({ type: 'RESET_ALL' });
      go('onboarding');
    }
  };

  const Row = ({ icon: I, label, danger, onClick, right }) => (
    <button className="list-row" onClick={onClick}>
      <I size={17} className={danger ? 'danger-icon' : 'row-icon'} />
      <span className="list-row-label">{label}</span>
      {right || <ChevronRight size={14} className="row-icon" />}
    </button>
  );

  return (
    <div>
      <div className="profile">
        <div className="avatar big">沐</div>
        <div>
          <h3 className="profile-name">{state.relationship.nickname}</h3>
          <small className="sub-text">已使用 {state.relationship.observedDays} 天</small>
        </div>
      </div>
      <Eyebrow>数据管理</Eyebrow>
      <div className="card list-card">
        <Row icon={Download} label="导出我的记录" onClick={exportData} />
        <Row icon={Trash2} label="删除所有数据" danger onClick={deleteAll} />
        <Row icon={Brain} label="Memory 管理" onClick={() => setShowMemory(s => !s)} />
        <Row icon={Archive} label="早期记录回顾"
          onClick={() => { if (reviewEligible.length) setShowReview(true); }}
          right={
            <span className="trend-sub">
              {reviewEligible.length
                ? `${reviewEligible.length} 条可简化 ›`
                : reviewStatus?.status === 'compressed'
                  ? `已简化 ${reviewStatus.count} 条`
                  : reviewStatus?.status === 'keep_all' ? '已保留全部' : '无需处理'}
            </span>
          } />
      </div>
      {showReview && (
        <DataReviewModal
          events={reviewEligible}
          onKeepAll={() => { dispatch({ type: 'RESOLVE_DATA_REVIEW', payload: { choice: 'KEEP_ALL' } }); setShowReview(false); }}
          onCompress={keepIds => { dispatch({ type: 'RESOLVE_DATA_REVIEW', payload: { choice: 'COMPRESS', keepIds } }); setShowReview(false); }}
        />
      )}
      {showMemory && (
        <div className="card list-card memory-panel">
          {state.patterns.map(p => (
            <div className="memory-row" key={p.id}>
              <div>
                <p className="card-text-sm">{p.title}</p>
                <small>{p.topic} · {p.occurrenceCount} 次 · 置信度 {Math.round(p.confidence * 100)}% · {PATTERN_STATUS[p.status]}</small>
              </div>
              <button className="memory-delete" onClick={() => dispatch({ type: 'DELETE_PATTERN', payload: p.id })}>移除</button>
            </div>
          ))}
          {state.patterns.length === 0 && <p className="empty-line">暂无记忆模式</p>}
        </div>
      )}
      <Eyebrow>隐私设置</Eyebrow>
      <div className="card list-card">
        <Row icon={Shield} label="截图保护" onClick={() => setScreenshotProtect(s => !s)}
          right={<span className={`toggle${screenshotProtect ? ' on' : ''}`} />} />
        <Row icon={Video} label="屏幕录制提示" onClick={() => setRecordAlert(s => !s)}
          right={<span className={`toggle${recordAlert ? ' on' : ''}`} />} />
      </div>
      <Eyebrow>关于</Eyebrow>
      <div className="card list-card">
        <Row icon={Info} label="版本 2.0" onClick={() => {}} right={null} />
        <Row icon={Shield} label="隐私政策" onClick={() => {}} />
      </div>
    </div>
  );
}
