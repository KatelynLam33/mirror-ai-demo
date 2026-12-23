import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { SEED, STORAGE_KEY } from './data/seed.js';
import { buildPatterns, evaluateSignals, deriveRelationshipState } from './services/ontology.js';
import { backfillEventWeight, compressEvent, lowWeightEligible } from './services/weighting.js';

function withDerived(state) {
  // Pattern / Signal / 关系状态 由本体引擎从事件推导（同类型计数阶梯 + 上下文信号评估）
  const patterns = buildPatterns(state.events, state.patterns || []);
  return {
    ...state,
    events: state.events.map(backfillEventWeight), // 历史事件回填内容权重（不改动原文）
    patterns,
    signals: evaluateSignals(state.events),
    relationshipState: deriveRelationshipState(patterns, state.events),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return withDerived({ ...structuredClone(SEED), ...JSON.parse(raw) });
  } catch (e) { /* corrupted storage -> reseed */ }
  return withDerived(structuredClone(SEED));
}

function reducer(state, action) {
  switch (action.type) {
    case 'COMPLETE_ONBOARDING':
      return { ...state, onboarded: true, relationship: { ...state.relationship, ...action.payload } };
    case 'ADD_EVENT':
      return withDerived({ ...state, events: [action.payload, ...state.events] });
    case 'UPDATE_EVENT':
      return { ...state, events: state.events.map(e => (e.id === action.payload.id ? { ...e, ...action.payload } : e)) };
    case 'EDIT_EVENT':
      // 事后修改历史记录：标记已编辑，引擎重建时 corrections 会降低置信度（规格：纠正更新 Memory 与 confidence）
      return withDerived({
        ...state,
        events: state.events.map(e => (e.id === action.payload.id
          ? { ...e, rawText: action.payload.rawText, title: action.payload.title, edited: true }
          : e)),
      });
    case 'DELETE_EVENT': {
      // 删除记录：同步移除以该记录为当前证据或支撑证据的 Reality Check，
      // 并清理其他事件上指向已删 RC 的 rcId 引用；模式/信号由引擎从剩余事件重建
      const id = action.payload;
      const realityChecks = state.realityChecks.filter(rc =>
        rc.currentEvidenceId !== id && !(rc.supportingEventIds || []).includes(id));
      const removedRcIds = new Set(
        state.realityChecks.filter(rc => !realityChecks.includes(rc)).map(rc => rc.id));
      const events = state.events
        .filter(e => e.id !== id)
        .map(e => (e.rcId && removedRcIds.has(e.rcId) ? { ...e, rcId: null } : e));
      return withDerived({ ...state, events, realityChecks });
    }
    case 'SET_PATTERNS':
      return { ...state, patterns: action.payload };
    case 'SET_SIGNALS':
      return { ...state, signals: action.payload };
    case 'ADD_REALITY_CHECK':
      return { ...state, realityChecks: [...state.realityChecks, action.payload] };
    case 'RESOLVE_REALITY_CHECK': {
      // userAction: confirmed | corrected | unsure | dismissed
      const { id, feedback } = action.payload;
      const notes = {
        confirmed: '已确认并查看相关证据', corrected: '已纠正，相关模式置信度已下调',
        unsure: '暂不判断，记录保留待观察', dismissed: '已忽略本次提示',
      };
      return withDerived({
        ...state,
        realityChecks: state.realityChecks.map(rc =>
          rc.id === id ? { ...rc, userAction: feedback, resolutionNote: notes[feedback] || '' } : rc),
        patterns: state.patterns.map(p => {
          const rc = state.realityChecks.find(r => r.id === id);
          if (!rc || p.id !== rc.relatedPatternId) return p;
          if (feedback === 'confirmed') {
            // 用户确认：保留矛盾事件并链接到 Pattern（历史永不删除）
            return {
              ...p,
              confirmedCount: (p.confirmedCount || 0) + 1,
              contradictoryEventIds: [...new Set([...(p.contradictoryEventIds || []), rc.currentEvidenceId])],
            };
          }
          if (feedback === 'corrected') {
            return {
              ...p,
              correctionHistory: [...(p.correctionHistory || []),
                { at: new Date().toISOString(), note: '用户纠正了 Reality Check 判断' }],
            };
          }
          return p;
        }),
      });
    }
    case 'DELETE_PATTERN':
      return { ...state, patterns: state.patterns.filter(p => p.id !== action.payload) };
    case 'RESOLVE_DATA_REVIEW': {
      // 三个月数据回顾：KEEP_ALL 将全部可简化记录标记为用户显式保留（不再进入回顾候选）；
      // COMPRESS 对未逐条保留的 LOW 记录执行压缩（保留时间戳/摘要/标签/模式关联/置信度快照，
      // 移除原文；模式历史不断裂）；keepIds 中的记录标记 reviewKept，原文完整保留
      const { choice, keepIds = [] } = action.payload;
      const eligibleIds = new Set(lowWeightEligible(state.events).map(e => e.id));
      if (choice === 'KEEP_ALL') {
        return withDerived({
          ...state,
          events: state.events.map(e => (eligibleIds.has(e.id) ? { ...e, reviewKept: true } : e)),
          dataReview: { status: 'keep_all', at: new Date().toISOString() },
        });
      }
      const keep = new Set(keepIds.filter(id => eligibleIds.has(id)));
      const compressIds = new Set([...eligibleIds].filter(id => !keep.has(id)));
      const confOf = id => {
        const p = state.patterns.find(pp => (pp.eventIds || []).includes(id));
        return p ? p.confidence : null;
      };
      return withDerived({
        ...state,
        events: state.events.map(e => {
          if (compressIds.has(e.id)) return compressEvent(e, confOf(e.id));
          if (keep.has(e.id)) return { ...e, reviewKept: true };
          return e;
        }),
        dataReview: {
          status: 'compressed', at: new Date().toISOString(),
          count: compressIds.size, keptCount: keep.size,
        },
      });
    }
    case 'RESET_ALL':
      return withDerived(structuredClone(SEED));
    default:
      return state;
  }
}

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }, [state]);
  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  return useContext(StoreCtx);
}
