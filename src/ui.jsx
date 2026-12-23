import React, { useEffect, useId, useRef, useState } from 'react';
import { Home, PenLine, Lightbulb, ChartLine, User, ArrowLeft, X, Trash2 } from 'lucide-react';
import { REVIEW_PROMPT_TEXT } from './services/weighting.js';
import { STICKERS, stickerFile } from './data/stickers.js';

export const fmtDate = (d, short) => (short ? d.slice(5) : d);

export function Nav({ route, go }) {
  const items = [
    ['home', '首页', Home], ['record', '记录', PenLine],
    ['timeline', '洞察', Lightbulb], ['report', '报告', ChartLine], ['me', '我', User],
  ];
  const active = ['pattern', 'insight', 'reality', 'risk', 'event'].includes(route) ? 'timeline'
    : route === 'year' ? 'report' : route;
  return (
    <nav className="nav" aria-label="主导航">
      {items.map(([id, label, I]) => (
        <button key={id} className={active === id ? 'active' : ''} aria-label={label} aria-current={active === id ? 'page' : undefined}
          onClick={() => go(id)}>
          <I size={20} aria-hidden="true" /><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export function Phone({ children, route, go, showNav = true }) {
  return (
    <div className="phone">
      {/* 页面级根容器：按 calm-space-page-background 工程包统一应用背景 */}
      <div className="screen calm-space-page-background">{children}</div>
      {showNav && <Nav route={route} go={go} />}
    </div>
  );
}

export function Back({ go, to, label = '返回' }) {
  return (
    <button className="back" onClick={() => (to ? go(to) : go('home'))}>
      <ArrowLeft size={15} /><span>{label}</span>
    </button>
  );
}

export function Eyebrow({ children }) {
  return <p className="eyebrow">{children}</p>;
}

export function Chip({ children, rose, amber, hue, onClick }) {
  return (
    <span className={`chip${rose ? ' rose' : ''}${amber ? ' amber' : ''}${hue ? ` ${hue}` : ''}${onClick ? ' clickable' : ''}`} onClick={onClick}>
      {children}
    </span>
  );
}

/* Calm Space 云团角色：天蓝→薰衣草→粉柔和渐变、大椭圆眼白+深色瞳孔+高光（state: idle | happy | sleep | wow） */
export function Mascot({ state = 'idle', size = 96, breathing = false, className = '' }) {
  const gid = useId().replace(/:/g, '');
  const eyes = state === 'sleep'
    ? (
      <g className="m-line">
        <path d="M28 44 Q33 38 38 44" />
        <path d="M62 44 Q67 38 72 44" />
      </g>
    )
    : (
      <g>
        <ellipse className="m-sclera" cx="33" cy="44" rx="7" ry="8.5" />
        <ellipse className="m-sclera" cx="67" cy="44" rx="7" ry="8.5" />
        <circle className="m-pupil" cx={state === 'wow' ? '33' : '34'} cy="45" r={state === 'wow' ? 4.2 : 3.2} />
        <circle className="m-pupil" cx={state === 'wow' ? '67' : '66'} cy="45" r={state === 'wow' ? 4.2 : 3.2} />
        <circle className="m-hi" cx="35.5" cy="43" r="1.3" />
        <circle className="m-hi" cx="67.5" cy="43" r="1.3" />
      </g>
    );
  const mouth = state === 'wow'
    ? <ellipse className="m-mouth-fill" cx="50" cy="58" rx="4.5" ry="5.5" />
    : state === 'happy'
      ? <path className="m-line m-mouth" d="M40 55 Q50 66 60 55" />
      : state === 'sleep'
        ? <path className="m-line" d="M45 59 Q50 62 55 59" />
        : <path className="m-line" d="M42 57 Q50 62 58 57" />;
  return (
    <div className={`mascot-stage${breathing ? ' breathing' : ''} ${className}`}>
      <svg className={`mascot ${state}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id={`mbody-${gid}`} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor="#8FD9EF" />
            <stop offset=".5" stopColor="#C9B8E8" />
            <stop offset="1" stopColor="#F5C7CB" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#mbody-${gid})`}
          d="M50 12 C60 5 76 6 84 14 C93 23 96 33 93 45 C91 55 89 61 83 69 C76 79 66 88 55 90 C42 93 30 89 22 81 C12 71 6 61 7 48 C8 34 16 20 28 14 C35 10 43 11 50 12 Z"
        />
        {state === 'happy' && (<><circle className="m-cheek" cx="26" cy="52" r="4.5" /><circle className="m-cheek" cx="74" cy="52" r="4.5" /></>)}
        {eyes}
        {mouth}
      </svg>
    </div>
  );
}

export function TrendBadge({ trend }) {
  // 层级：需要关注（↑ 警示色）高于 改善中（↓ 平稳色）；箭头与颜色已按层级对调
  const map = {
    改善: ['good', '↓', '改善中'], 上升: ['warn', '↓', '频率上升'],
    关注: ['warn', '↑', '需要关注'], 稳定: ['flat', '→', '稳定'],
  };
  const [cls, arrow, label] = map[trend] || map['稳定'];
  return <span className={`trend ${cls}`}><b>{arrow}</b>{label}</span>;
}

export function EventRow({ event, onClick, badge }) {
  return (
    <button className="event-row" onClick={onClick}>
      <i className={`dot${event.rcId ? '' : ' lavender'}`} />
      <div className="event-main">
        <p>{event.title}</p>
        <small>{fmtDate(event.date, true)} · {event.topic} · {(event.emotion || []).join('、')}</small>
      </div>
      {badge}
    </button>
  );
}

/* 左滑删除的记录行（微信式交互）：左滑露出删除按钮，点击弹确认框，确认后删除 */
const SWIPE_OPEN = -76;

export function SwipeableEventRow({ event, onClick, badge, onDelete }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const offsetRef = useRef(0);
  const dragRef = useRef({ startX: 0, startY: 0, base: 0, moved: false, axis: null });

  const apply = v => { offsetRef.current = v; setOffset(v); };
  const snap = () => apply(offsetRef.current < SWIPE_OPEN / 2 ? SWIPE_OPEN : 0);

  const onPointerDown = e => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, base: offsetRef.current, moved: false, axis: null };
    setDragging(true);
  };

  useEffect(() => {
    if (!dragging) return undefined;
    const move = ev => {
      const s = dragRef.current;
      const dx = ev.clientX - s.startX;
      const dy = ev.clientY - s.startY;
      if (!s.axis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        s.axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
        if (s.axis === 'v') { setDragging(false); return; } // 纵向滚屏让位给页面
      }
      s.moved = true;
      apply(Math.min(0, Math.max(SWIPE_OPEN, s.base + dx)));
    };
    const up = () => {
      setDragging(false);
      const s = dragRef.current;
      if (!s.moved) {
        if (offsetRef.current !== 0) apply(0);      // 已展开时点按 = 收起
        else if (onClick) onClick();                // 未展开时点按 = 进入详情
        return;
      }
      snap();
    };
    const cancel = () => { setDragging(false); snap(); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [dragging]);

  return (
    <div className="swipe-row">
      <button className="swipe-delete" aria-label="删除记录"
        onClick={() => { apply(0); setConfirming(true); }}>
        <Trash2 size={16} /><span>删除</span>
      </button>
      <div
        className={`swipe-content${dragging ? ' dragging' : ''}`}
        style={{ transform: `translateX(${offset}px)` }}
        role="button" tabIndex={0}
        onPointerDown={onPointerDown}
        onKeyDown={e => { if (e.key === 'Enter' && onClick) onClick(); }}
      >
        <i className={`dot${event.rcId ? '' : ' lavender'}`} />
        <div className="event-main">
          <p>{event.title}</p>
          <small>{fmtDate(event.date, true)} · {event.topic} · {(event.emotion || []).join('、')}</small>
        </div>
        {badge}
      </div>
      {confirming && (
        <div className="modal-mask fixed" onClick={() => setConfirming(false)}>
          <div className="modal-card" style={{ maxWidth: 340 }} onClick={e => e.stopPropagation()}>
            <h2 className="h2">删除这条记录？</h2>
            <p className="modal-text">
              「{event.title}」将被永久删除，相关模式的证据数量与置信度会同步更新。该操作无法恢复。
            </p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setConfirming(false)}>取消</button>
              <button className="btn-primary danger"
                onClick={() => { setConfirming(false); if (onDelete) onDelete(); }}>确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AICard({ children, onClick, linkText }) {
  return (
    <button className="ai-card" onClick={onClick}>
      <em>AI</em>
      <p>{children}</p>
      {linkText && <span className="ai-link">{linkText}</span>}
    </button>
  );
}

/* 三个月数据回顾弹窗：列明待简化记录清单，用户可逐条保留原文；
   隐私/数据管理提示，绝不自动删除；压缩保留结构化证据 */
export function DataReviewModal({ events = [], onKeepAll, onCompress }) {
  const [kept, setKept] = useState(() => new Set());
  const toggleKeep = id => {
    setKept(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const compressCount = events.length - kept.size;
  return (
    <div className="modal-mask fixed">
      <div className="modal-card" style={{ maxWidth: 340 }}>
        <h2 className="h2">数据回顾</h2>
        <p className="modal-text">{REVIEW_PROMPT_TEXT}</p>
        <p className="modal-text">
          以下 {events.length} 条低权重记录可简化。简化后保留时间、摘要、标签与模式关联，
          不保存完整原文；不会删除任何记录，模式分析不受影响。
        </p>
        <div className="review-list">
          {events.map(e => {
            const isKept = kept.has(e.id);
            return (
              <div className="review-item" key={e.id}>
                <div className="review-item-main">
                  <p>{e.title}</p>
                  <small>{e.date} · {e.topic}</small>
                </div>
                <button
                  className={`keep-pill${isKept ? ' on' : ''}`}
                  onClick={() => toggleKeep(e.id)}
                >{isKept ? '已保留原文' : '保留原文'}</button>
              </div>
            );
          })}
        </div>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onKeepAll}>保留全部</button>
          <button className="btn-primary" disabled={compressCount === 0}
            onClick={() => onCompress([...kept])}>简化 {compressCount} 条记录</button>
        </div>
      </div>
    </div>
  );
}

/* 证据抽屉：任何洞察可回溯到证据记录 */
export function EvidenceDrawer({ title = '证据记录', events, onClose, onOpen, emptyText = '暂未形成稳定模式' }) {
  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="drawer" onClick={e => e.stopPropagation()}>
        <div className="drawer-head">
          <span>{title}</span>
          <button aria-label="关闭" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="drawer-body">
          {(!events || events.length === 0) && <p className="empty-line">{emptyText}</p>}
          {(events || []).map(e => (
            <button className="drawer-evidence" key={e.id} onClick={() => onOpen && onOpen(e)}>
              <div className="drawer-evidence-top">
                <span className="drawer-date">{e.date}</span>
                <span className="drawer-topic">{e.topic}</span>
                {e.sticker && (
                  <img className="sticker-mini" src={`${import.meta.env.BASE_URL}stickers/${stickerFile(e.sticker)}`} alt="表情贴纸" />
                )}
              </div>
              <p>{e.rawText || e.title}</p>
              <small>{(e.emotion || []).join('、')}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 表情贴纸选择器（24 枚第三方参考贴纸，贴到当天日历日期） */
export function StickerPicker({ selected, onSelect, onClose }) {
  return (
    <div className="modal-mask bottom" onClick={onClose}>
      <div className="sticker-sheet" onClick={e => e.stopPropagation()}>
        <div className="drawer-head">
          <span>选择表情贴纸</span>
          <button aria-label="关闭" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="sticker-grid">
          {STICKERS.map(s => (
            <button
              key={s.id}
              className={`sticker-cell${selected === s.id ? ' on' : ''}`}
              aria-label={s.label}
              title={s.label}
              onClick={() => onSelect(s.id)}
            >
              <img src={`${import.meta.env.BASE_URL}stickers/${s.file}`} alt={s.label} loading="lazy" />
            </button>
          ))}
        </div>
        <p className="sticker-note">表情贴纸为 Calm Space 云朵角色适配版重绘资产，仅用于表达当天的心情</p>
      </div>
    </div>
  );
}
