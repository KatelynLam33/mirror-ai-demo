// ---------------------------------------------------------------------------
// Mirror AI — AI Service Interface（本体驱动版）
//
// 当前为 Mock 实现：规则引擎见 services/ontology.js。
// 接入真实 LLM/RAG 时以相同签名替换本模块；prompt 约束见 src/ai/prompt_pack.md。
// 上层页面不感知实现差异。
// ---------------------------------------------------------------------------

import {
  extract, recallByType, detectContradiction, buildPatterns, evaluateSignals,
  sanitize, monthsBetween, today,
} from './ontology.js';

export const AIService = {
  /** Step 1-3: 事实 / 行为 / 心理标签抽取 */
  async analyzeText(text) {
    const x = extract(text);
    return {
      ...x,
      topic: x.topic,
      emotion: x.emotions,
      need: text.includes('重视') ? '被重视' : '',
      behavior: x.behaviorSignals[0] ? x.behaviorSignals[0].label : '',
      impact: text.includes('不被重视') ? '觉得时间不被重视' : '',
      summary: sanitize(`本次记录已提取 ${x.observedFacts.length} 条观察事实、${x.behaviorSignals.length} 个行为信号。`),
    };
  },

  /** Step 5-6: 记忆检索 + 时间验证 */
  async recallHistory(analysis, events) {
    const r = recallByType(analysis.canonicalType, events);
    const now = new Date();
    const thisMonth = events.filter(e => {
      const d = new Date(e.date);
      return e.canonicalType === analysis.canonicalType &&
        d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
    return {
      related: r.sameType.slice(0, 5),
      historyCount: r.sameType.length,
      thisMonth: thisMonth + 1,
      months: r.persistenceMonths,
      count: r.count,
    };
  },

  /** Step 7: 矛盾检测 / Reality Check（三类触发器） */
  async detectRealityCheck(analysis, events, patterns) {
    const c = detectContradiction(analysis, events);
    if (!c) return null;
    const pattern = patterns.find(p => p.canonicalType === analysis.canonicalType);
    return {
      id: 'rc' + Date.now(),
      triggerType: c.triggerType,
      relatedPatternId: pattern ? pattern.id : null,
      currentEvidenceId: null, // 由管线在事件创建后回填
      supportingEventIds: c.supportingIds,
      contradictingEventIds: [],
      confidence: c.confidence,
      userAction: null,
      resolutionNote: null,
    };
  },

  /** Step 8-9: Pattern 重建 + 信号评估 */
  applyPatterns(analysis, newEvent, patterns, events) {
    const all = [newEvent, ...events];
    const next = buildPatterns(all, patterns);
    const pattern = next.find(p => p.canonicalType === analysis.canonicalType) || null;
    return { patterns: next, pattern };
  },

  evaluateSignals,

  /** 每条 AI 文案输出前都经过语言守卫 */
  sanitize,

  _internal: { monthsBetween, today },
};
