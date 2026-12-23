import React, { useState, useEffect, useRef } from 'react';
import { PenLine, ChevronRight, Mic, Image as ImageIcon, Check, X, SmilePlus } from 'lucide-react';
import { useStore } from '../store.jsx';
import { AIService } from '../services/ai.js';
import { extract } from '../services/ontology.js';
import { computeContentWeight, shouldShowReview, lowWeightEligible, WEIGHT_PROMPT_TEXT } from '../services/weighting.js';
import { Eyebrow, SwipeableEventRow, AICard, TrendBadge, DataReviewModal, Mascot, StickerPicker } from '../ui.jsx';
import { stickerFile } from '../data/stickers.js';

/* ---------------- P01 Onboarding（截屏 1:1 版式：标题 → 大角色 → 按钮 → 口号） ---------------- */
export function OnboardingPage({ go }) {
  const { state } = useStore();
  // 已引导过的用户重看 intro：「开始」直接回首页，不再重复设置流程
  const next = () => go(state.onboarded ? 'home' : 'setup');
  return (
    <div className="intro-page">
      <div className="intro-head">
        <h1 className="intro-title">Mirror AI</h1>
      </div>
      <div className="intro-visual">
        <img className="intro-mascot" src={`${import.meta.env.BASE_URL}mascot-blue.png`} alt="Mirror AI 陪伴角色" />
      </div>
      <div className="intro-foot">
        <button className="btn-primary" onClick={next}>开始</button>
        <p className="intro-slogan">每天记录一点，在亲密关系的多棱镜中看见自己</p>
      </div>
    </div>
  );
}

/* ---------------- P02 Relationship Setup ---------------- */
export function SetupPage({ go }) {
  const { dispatch } = useStore();
  const [start, setStart] = useState('2024-03');
  const [stage, setStage] = useState('恋爱中');
  const [concern, setConcern] = useState('');
  const done = (skip) => {
    dispatch({ type: 'COMPLETE_ONBOARDING', payload: skip ? {} : { start, stage, concern } });
    go('home');
  };
  return (
    <div>
      <h1 className="h1">告诉我一点背景</h1>
      <p className="sub-text">这些信息帮助 Mirror AI 更好地理解你的情况</p>
      <label className="field-label">关系开始时间</label>
      <div className="field">
        <input type="month" value={start} onChange={e => setStart(e.target.value)} />
      </div>
      <label className="field-label">当前阶段</label>
      <div className="chips selectable">
        {['恋爱中', '同居', '长距', '婚姻'].map(s => (
          <button key={s} className={`chip-option${stage === s ? ' active' : ''}`} onClick={() => setStage(s)}>{s}</button>
        ))}
      </div>
      <label className="field-label">现在最困扰你的是什么<span className="optional">（可选）</span></label>
      <textarea className="field textarea" placeholder="比如：他经常临时改变计划，我不确定这是否正常..."
        value={concern} onChange={e => setConcern(e.target.value)} />
      <button className="btn-primary" onClick={() => done(false)}>保存并开始</button>
      <button className="btn-ghost" onClick={() => done(true)}>跳过</button>
    </div>
  );
}

/* ---------------- P03 Home ---------------- */
export function HomePage({ go }) {
  const { state, dispatch } = useStore();
  const { relationship, events, patterns, realityChecks } = state;
  const [showReview, setShowReview] = useState(false);
  const pendingRC = realityChecks.find(rc => !rc.userAction);
  const watchPattern = patterns.find(p => p.polarity === 'risk' && p.occurrenceCount >= 3) || patterns[0];
  const protectiveCount = (state.signals.protective || []).length;
  const reviewEligible = shouldShowReview(events, state.dataReview);
  return (
    <div>
      <header className="home-top">
        <h1 className="display">下午好，{relationship.nickname}</h1>
        <div className="avatar">沐</div>
      </header>
      <section className="card hero">
        <span>Mirror AI 已陪伴观察</span>
        <b>{relationship.observedDays} 天</b>
        <small>共记录 {events.length} 件事 · 发现 {patterns.length} 个模式{protectiveCount > 0 ? ` · ${protectiveCount} 个保护性信号` : ''}</small>
        {/* Banner 表情：录屏中的蓝色角色（1:1 提取，呼吸浮动动效，无底框） */}
        <img className="hero-sticker" src={`${import.meta.env.BASE_URL}mascot-blue.png`} alt="陪伴角色" />
      </section>
      <button className="record-entry card" onClick={() => go('record')}>
        <span className="iconbox"><PenLine size={15} /></span>
        <span className="record-entry-text">今天发生了什么？</span>
        <ChevronRight size={16} />
      </button>
      {pendingRC && (
        <button className="rc-banner" onClick={() => go('reality', { rcId: pendingRC.id })}>
          <span className="rc-banner-dot" />
          <span>有一条内容值得回看（Reality Check）</span>
          <ChevronRight size={14} />
        </button>
      )}
      {reviewEligible && (
        <button className="rc-banner lavender" onClick={() => setShowReview(true)}>
          <span className="rc-banner-dot" />
          <span>你已记录超过 3 个月，可以回顾早期低权重记录</span>
          <ChevronRight size={14} />
        </button>
      )}
      <Eyebrow>AI 观察</Eyebrow>
      {watchPattern && (
        <AICard onClick={() => go('pattern', { patternId: watchPattern.id })} linkText="查看证据 →">
          {watchPattern.occurrenceCount >= 3
            ? `在过去 ${watchPattern.duration} 中，“${watchPattern.title}”出现了 ${watchPattern.occurrenceCount} 次，已形成候选模式。三次是观察阈值而非事实真值，仍在持续验证。`
            : `“${watchPattern.title}”目前出现 ${watchPattern.occurrenceCount} 次，尚未形成稳定模式，继续记录将帮助判断。`}
        </AICard>
      )}
      <Eyebrow>最近记录</Eyebrow>
      <div className="card list-card">
        {events.length === 0 && <p className="empty-line">暂无记录，写下第一条吧</p>}
        {events.slice(0, 3).map(e => (
          <SwipeableEventRow key={e.id} event={e}
            badge={e.rcId ? <span className="rc-badge">RC</span> : e.edited ? <span className="edited-badge">已编辑</span> : null}
            onClick={() => go('event', { eventId: e.id })}
            onDelete={() => dispatch({ type: 'DELETE_EVENT', payload: e.id })} />
        ))}
      </div>
      {showReview && (
        <DataReviewModal
          events={lowWeightEligible(events)}
          onKeepAll={() => { dispatch({ type: 'RESOLVE_DATA_REVIEW', payload: { choice: 'KEEP_ALL' } }); setShowReview(false); }}
          onCompress={keepIds => { dispatch({ type: 'RESOLVE_DATA_REVIEW', payload: { choice: 'COMPRESS', keepIds } }); setShowReview(false); }}
        />
      )}
    </div>
  );
}

/* ---------------- P04 Record ---------------- */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

function makeThumb(dataUrl) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const scale = Math.min(1, 320 / img.width);
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export function RecordPage({ go, startProcessing }) {
  const [text, setText] = useState('');
  const [holding, setHolding] = useState(false);   // 按住说话中
  const [canceling, setCanceling] = useState(false); // 上滑进入取消区
  const [talkTime, setTalkTime] = useState(0);
  const [status, setStatus] = useState(null); // {text, pulse}
  const [thumb, setThumb] = useState(null);
  const [sticker, setSticker] = useState(null);        // 自选表情贴纸（贴在对应日期）
  const [pickerOpen, setPickerOpen] = useState(false);
  const [weightPrompt, setWeightPrompt] = useState(null); // {clean, w} MEDIUM 短文本多标签时询问
  const fileRef = useRef(null);
  const srRef = useRef(null);
  const mockTimerRef = useRef(null);
  const clockRef = useRef(null);
  const holdingRef = useRef(false);
  const cancelRef = useRef(false);
  const baseTextRef = useRef('');
  const startYRef = useRef(null);
  const MAX_LEN = 500;
  const capText = s => (s.length > MAX_LEN ? s.slice(0, MAX_LEN) : s);

  /* ----- 按住说话：实时转写，松手完成，上滑取消 ----- */
  const fmtTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // 模拟逐字转写通道（iOS Safari 无 STT，或 SpeechRecognition 网络不可用时的兜底）
  const startMockTranscribe = () => {
    if (mockTimerRef.current || !holdingRef.current) return;
    const sample = '今天他又一次临时取消了我们的安排，我没有生气，但觉得很失望。';
    let i = 0;
    mockTimerRef.current = setInterval(() => {
      if (!holdingRef.current || cancelRef.current) return;
      i += 1;
      const base = baseTextRef.current ? baseTextRef.current + ' ' : '';
      setText(capText(base + sample.slice(0, i)));
      if (i >= sample.length) { clearInterval(mockTimerRef.current); mockTimerRef.current = null; }
    }, 160);
  };
  const stopSR = () => {
    if (srRef.current) { try { srRef.current.stop(); } catch (err) {} srRef.current = null; }
  };

  const startTalk = e => {
    e.preventDefault();
    if (holdingRef.current) return;
    holdingRef.current = true;
    cancelRef.current = false;
    baseTextRef.current = text;
    startYRef.current = e.clientY ?? null;
    setHolding(true);
    setCanceling(false);
    setTalkTime(0);
    clockRef.current = setInterval(() => setTalkTime(t => t + 1), 1000);

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      // 实时语音识别：最终句 + 中间结果实时写入输入框
      let finalText = '';
      let gotResult = false;
      const r = new SR();
      r.lang = 'zh-CN'; r.continuous = true; r.interimResults = true;
      r.onresult = ev => {
        if (!holdingRef.current) return;
        gotResult = true;
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) finalText += res[0].transcript;
          else interim += res[0].transcript;
        }
        if (!cancelRef.current) {
          const base = baseTextRef.current ? baseTextRef.current + ' ' : '';
          setText(capText(base + finalText + interim));
        }
      };
      // 按住期间识别会话自动结束时自动重启
      r.onend = () => { if (holdingRef.current && srRef.current) { try { r.start(); } catch (err) {} } };
      // 识别服务不可用（如无网络连接 Google 语音服务）时切换兜底通道
      r.onerror = () => { if (holdingRef.current) { stopSR(); startMockTranscribe(); } };
      srRef.current = r;
      try { r.start(); } catch (err) { stopSR(); startMockTranscribe(); return; }
      // 静默失败兜底：3 秒内无任何识别结果则切换通道
      setTimeout(() => {
        if (holdingRef.current && !gotResult && srRef.current) { stopSR(); startMockTranscribe(); }
      }, 3000);
    } else {
      startMockTranscribe();
    }
  };

  const moveTalk = e => {
    if (!holdingRef.current) return;
    const y = e.clientY;
    if (y == null || startYRef.current == null) return;
    const inCancelZone = startYRef.current - y > 70;
    if (inCancelZone !== cancelRef.current) {
      cancelRef.current = inCancelZone;
      setCanceling(inCancelZone);
    }
  };

  const endTalk = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    clearInterval(clockRef.current); clockRef.current = null;
    if (srRef.current) { try { srRef.current.stop(); } catch (err) {} srRef.current = null; }
    if (mockTimerRef.current) { clearInterval(mockTimerRef.current); mockTimerRef.current = null; }
    if (cancelRef.current) setText(baseTextRef.current); // 取消：还原输入框
    cancelRef.current = false;
    setHolding(false);
    setCanceling(false);
  };

  // 按住期间在 window 上监听移动与松手
  useEffect(() => {
    if (!holding) return undefined;
    const move = ev => moveTalk(ev);
    const up = () => endTalk();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [holding]);

  /* ----- 图片：相册选择 → 本地 OCR 提取文字 → 追加进记录 ----- */
  const pickImage = () => fileRef.current && fileRef.current.click();
  const onPickImage = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await new Promise(res => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result);
      reader.onerror = () => res(null);
      reader.readAsDataURL(file);
    });
    if (dataUrl) setThumb(await makeThumb(dataUrl));
    setStatus({ text: '正在识别图片中的文字…', pulse: false });
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
      const worker = await window.Tesseract.createWorker('chi_sim', 1, {
        logger: m => {
          if (m.status === 'recognizing text') {
            setStatus({ text: `正在识别图片中的文字… ${Math.round(m.progress * 100)}%`, pulse: false });
          }
        },
      });
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const t = (data.text || '').replace(/\s+/g, ' ').trim();
      if (t) {
        setText(s => capText((s ? s + ' ' : '') + t));
        setStatus(null);
      } else {
        setStatus({ text: '未识别到文字，已保留图片附件', pulse: false });
        setTimeout(() => setStatus(null), 2500);
      }
    } catch (err) {
      setStatus({ text: '文字识别失败，已保留图片附件', pulse: false });
      setTimeout(() => setStatus(null), 2500);
    }
  };

  const save = () => {
    const clean = text.trim();
    if (!clean) return;
    // 内容权重判定：≤50 字且 ≥2 个标签时，按规格先询问保留方式再进入处理管线
    const tagCount = new Set(extract(clean).behaviorSignals.flatMap(s => s.tagIds)).size;
    const w = computeContentWeight({ characterCount: clean.length, tagCount });
    if (w.needsPrompt) { setWeightPrompt({ clean, w }); return; }
    startProcessing({ rawText: clean, thumb, weightResult: w, compress: false, sticker });
  };
  const confirmWeight = compress => {
    const p = weightPrompt;
    setWeightPrompt(null);
    startProcessing({ rawText: p.clean, thumb, weightResult: p.w, compress, sticker });
  };
  return (
    <div className="record-page">
      <h2 className="h2">今天发生了什么？</h2>
      <div className="record-box-wrap">
        <textarea className="record-box" value={text} maxLength={MAX_LEN}
          onChange={e => setText(capText(e.target.value))}
          placeholder="写下今天发生的事情，以及你的感受..." />
        <span className="char-count">{text.length}/{MAX_LEN}字</span>
      </div>
      <p className="auto-tag-note">保存后系统将根据内容自动标注情绪与主题</p>
      {thumb && (
        <div className="thumb-chip">
          <img src={thumb} alt="附件" />
          <span>图片附件 · 已提取文字</span>
          <button aria-label="移除附件" onClick={() => setThumb(null)}><X size={15} /></button>
        </div>
      )}
      {sticker && (
        <div className="thumb-chip sticker-chip">
          <img src={`${import.meta.env.BASE_URL}stickers/${stickerFile(sticker)}`} alt="表情贴纸" />
          <span>已选表情贴纸 · 将贴在当天日历上</span>
          <button aria-label="移除贴纸" onClick={() => setSticker(null)}><X size={15} /></button>
        </div>
      )}
      {status && (
        <div className="record-status">
          {status.pulse && <span className="pulse-dot" />}
          <span>{status.text}</span>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onPickImage} />
      <div className="composer">
        {holding && (
          <div className={`talk-panel${canceling ? ' cancel' : ''}`}>
            <div className="talk-wave">
              {[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ animationDelay: `${i * 0.09}s` }} />)}
            </div>
            <p className="talk-time">{fmtTime(talkTime)}</p>
            <p className="talk-hint">{canceling ? '松开手指，取消' : '正在转写 · 松手完成 · 上滑取消'}</p>
          </div>
        )}
        <div className="composer-tools">
          <button
            aria-label="按住说话"
            className={`mic-hold${holding ? ' holding' : ''}`}
            onPointerDown={startTalk}
            onContextMenu={e => e.preventDefault()}
          ><Mic size={20} /></button>
          <button aria-label="添加图片" onClick={pickImage}><ImageIcon size={20} /></button>
          <button aria-label="添加表情贴纸" onClick={() => setPickerOpen(true)}><SmilePlus size={20} /></button>
        </div>
        <button className="btn-primary btn-sm" disabled={!text.trim()} onClick={save}>保存</button>
      </div>
      {pickerOpen && (
        <StickerPicker
          selected={sticker}
          onSelect={id => { setSticker(id); setPickerOpen(false); }}
          onClose={() => setPickerOpen(false)}
        />
      )}
      {weightPrompt && (
        <div className="modal-mask" onClick={() => setWeightPrompt(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <h2 className="h2">保留方式</h2>
            <p className="modal-text">{WEIGHT_PROMPT_TEXT}</p>
            <p className="modal-text">
              简化记录将保留时间、摘要与标签，不保存完整原文；该选择不影响 AI 对长期模式的判断。
            </p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => confirmWeight(true)}>简化记录</button>
              <button className="btn-primary" onClick={() => confirmWeight(false)}>保留完整记录</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- P05 Processing ---------------- */
const STEPS = ['提取事件', '回看历史', '更新记忆'];

export function ProcessingPage({ pipeline }) {
  const [step, setStep] = useState(0);
  const doneRef = useRef(false);
  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 700);
    const t2 = setTimeout(() => setStep(2), 1500);
    const t3 = setTimeout(() => { if (!doneRef.current) { doneRef.current = true; pipeline.finish(); } }, 2400);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, []);
  return (
    <div className="center-page">
      <Mascot state={step >= STEPS.length ? 'happy' : 'idle'} size={104} breathing={step < STEPS.length} />
      <h2 className="h2">Mirror AI 正在理解这次记录</h2>
      <div className="steps">
        {STEPS.map((label, i) => (
          <div className="step" key={label}>
            <div className={`step-dot ${i < step ? 'done' : i === step ? 'doing' : ''}`}>
              {i < step ? <Check size={13} /> : i === step ? <span className="pulse-dot" /> : <span className="step-num">{i + 1}</span>}
            </div>
            <span className={i <= step ? 'step-label active' : 'step-label'}>{label}</span>
            <span className={`step-state ${i < step ? 'ok' : i === step ? 'doing' : ''}`}>
              {i < step ? '完成' : i === step ? '进行中' : '等待'}
            </span>
          </div>
        ))}
      </div>
      <p className="sub-text">{pipeline.hint}</p>
    </div>
  );
}
