// ---------------------------------------------------------------------------
// Mirror AI — Ontology Engine（纯函数，无 UI 依赖，可独立测试）
//
// 管线：Fact Extraction → Behavior Extraction → Psychology Tagging
//       → Memory Retrieval → Temporal Validation → Contradiction/RC
//       → Risk + Protective Signals → Confidence → Evidence-backed Insight
//
// 核心规则：
// - 同类型 1 次=event_signal，2 次=recurring_candidate，>=3=candidate_pattern；
//   >=3 是"形成阈值"而非"事实阈值"。
// - 观察与推断分离；每条信号可回溯到证据事件。
// - 关键词单独出现绝不触发高风险；风险需 frequency+persistence+severity+impact。
// - 诊断性/确定性语言被守卫拦截。
// ---------------------------------------------------------------------------

import { CANONICAL_TYPES, BLOCKED_TERMS, THRESHOLDS, DOMAINS } from '../ai/ontology.js';

const EMOTION_KEYWORDS = ['失望', '失落', '委屈', '焦虑', '不安', '愤怒', '难过', '害怕', '平静', '开心', '矛盾'];
const NEGATIVE_EMOTIONS = ['失望', '失落', '委屈', '焦虑', '不安', '愤怒', '难过', '害怕'];

function pad(n) { return String(n).padStart(2, '0'); }
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function monthsBetween(a, b) {
  return Math.max(0, Math.round((new Date(b) - new Date(a)) / (30.4 * 24 * 3600 * 1000)));
}

/* ---------- 语言守卫 ---------- */
export function sanitize(text) {
  if (!text) return text;
  let out = text;
  for (const term of BLOCKED_TERMS) out = out.split(term).join('（已拦截的不当表述）');
  return out;
}
export function containsBlockedLanguage(text) {
  return BLOCKED_TERMS.some(t => (text || '').includes(t));
}

/* ---------- Step 1-3: 事实 / 行为 / 心理标签抽取 ---------- */
export function extract(text) {
  const clean = (text || '').trim();
  const sentences = clean.split(/[。！？!?\n]/).map(s => s.trim()).filter(Boolean);

  // canonical type 匹配（关键词评分）
  const matched = [];
  for (const [id, def] of Object.entries(CANONICAL_TYPES)) {
    let score = 0;
    for (const kw of def.keywords || []) if (clean.includes(kw)) score += 1;
    if (def.regex && def.regex.test(clean)) score += 2;
    if (score > 0) matched.push({ id, def, score });
  }
  matched.sort((a, b) => b.score - a.score);
  const primary = matched[0] || null;

  const emotions = EMOTION_KEYWORDS.filter(e => clean.includes(e));
  const isAbsolute = Boolean(CANONICAL_TYPES.absolute_framing.regex.test(clean));

  // 观察事实（客观句子）vs 推断（对冲措辞，绝不与观察混同）
  const observedFacts = sentences.slice(0, 3).map(s => ({
    type: 'observed', text: s, span: clean.indexOf(s),
  }));
  const inferences = [];
  if (primary && primary.def.polarity === 'risk') {
    inferences.push({
      type: 'inferred',
      text: sanitize(`本次记录与"${primary.def.label}"相关的信号一致，可能值得关注。`),
    });
  }
  if (primary && primary.def.polarity === 'protective') {
    inferences.push({
      type: 'inferred',
      text: sanitize(`本次记录包含"${primary.def.label}"的信号，这可能是一个积极变化。`),
    });
  }
  if (isAbsolute) {
    inferences.push({
      type: 'inferred',
      text: '记录中包含绝对化表述（"从来/一直/总是"类），这类表述值得与历史记录对照。',
    });
  }

  const behaviorSignals = matched.map(m => ({
    canonicalType: m.id, label: m.def.label, tagIds: m.def.tagIds,
    polarity: m.def.polarity, topic: m.def.topic,
  }));

  return {
    canonicalType: primary ? primary.id : null,
    // 未匹配任何 canonical type 时归入「其他」，避免虚增特定主题计数
    topic: primary ? primary.def.topic : '其他',
    emotions: emotions.length ? emotions.slice(0, 3) : ['失落'],
    isAbsolute,
    observedFacts,
    inferences,
    behaviorSignals,
    title: clean.length > 16 ? clean.slice(0, 16) + '…' : clean,
    suggestedEmotions: ['失望', '失落', '委屈', '愤怒'],
  };
}

/* ---------- Step 5-6: 记忆检索 + 时间验证（同类型计数阶梯） ---------- */
export function patternStatus(count) {
  if (count >= THRESHOLDS.pattern) return 'candidate_pattern';
  if (count === THRESHOLDS.candidate) return 'recurring_candidate';
  return 'event_signal';
}

export function recallByType(canonicalType, events) {
  if (!canonicalType) return { sameType: [], count: 0, persistenceMonths: 0 };
  const sameType = events
    .filter(e => e.canonicalType === canonicalType)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const count = sameType.length + 1; // 含本次
  const first = sameType.length ? sameType[sameType.length - 1].date : today();
  return { sameType, count, persistenceMonths: Math.max(1, monthsBetween(first, today()) + 1) };
}

/* ---------- 置信度模型 ---------- */
export function computeConfidence({ count, persistenceMonths, contradictions = 0, corrections = 0, confirmed = 0 }) {
  let c = 0.25 + Math.min(count, 6) * 0.07;             // 重复
  c += Math.min(persistenceMonths, 12) * 0.008;          // 持续性
  c += confirmed * 0.05;                                  // 用户确认
  c -= contradictions * 0.10;                             // 矛盾
  c -= corrections * 0.12;                                // 用户纠正
  return Math.min(0.9, Math.max(0.15, +c.toFixed(2)));
}

/* ---------- Step 7: 矛盾检测 / Reality Check ---------- */
export function detectContradiction(extraction, events) {
  // idealization_gap：绝对化正面表述 vs 反复出现的负性行为记录
  if (extraction.isAbsolute) {
    const negative = events.filter(e =>
      NEGATIVE_EMOTIONS.some(em => (e.emotion || []).includes(em)) && !e.rcId);
    if (negative.length >= 2) {
      return {
        triggerType: 'idealization_gap',
        supportingIds: negative.slice(0, 3).map(e => e.id),
        confidence: 0.62,
      };
    }
  }
  // emotional_logic_gap：正向情绪/正面框架 vs 同主题负向历史
  const positive = ['开心', '平静'].some(em => extraction.emotions.includes(em));
  if (positive && extraction.canonicalType) {
    const sameTopicNegative = events.filter(e =>
      e.topic === extraction.topic &&
      NEGATIVE_EMOTIONS.some(em => (e.emotion || []).includes(em)));
    if (sameTopicNegative.length >= 2) {
      return {
        triggerType: 'emotional_logic_gap',
        supportingIds: sameTopicNegative.slice(0, 3).map(e => e.id),
        confidence: 0.55,
      };
    }
  }
  return null;
}

/* ---------- Step 8: 风险 + 保护信号（上下文完整才升级） ---------- */
export function evaluateSignals(events, opts = {}) {
  const byType = {};
  for (const e of events) {
    if (!e.canonicalType) continue;
    (byType[e.canonicalType] = byType[e.canonicalType] || []).push(e);
  }
  const signals = [];
  for (const [typeId, list] of Object.entries(byType)) {
    const def = CANONICAL_TYPES[typeId];
    if (!def || def.polarity === 'neutral') continue;
    const sorted = list.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const count = sorted.length;
    const first = sorted[sorted.length - 1].date;
    const persistenceMonths = Math.max(1, monthsBetween(first, sorted[0].date) + 1);
    const negativeEmotionCount = sorted.filter(e =>
      NEGATIVE_EMOTIONS.some(em => (e.emotion || []).includes(em))).length;

    // 严重度：关键词绝不单独决定；需结合频次与持续性
    let severity = 'low';
    if (def.polarity === 'risk') {
      if (def.severityBase === 'high' && count >= 2) severity = 'high';          // 安全类：重复出现才升级
      else if (count >= THRESHOLDS.pattern && persistenceMonths >= 3) severity = 'medium';
      else severity = 'low';
    }
    const confidence = computeConfidence({ count, persistenceMonths });
    const userImpact = negativeEmotionCount >= 2 ? '高' : negativeEmotionCount === 1 ? '中' : '低';

    signals.push({
      id: 'sig_' + typeId,
      type: def.polarity, // risk | protective
      canonicalType: typeId,
      label: def.label,
      domain: def.tagIds[0],
      severity,
      frequency: `${count}次/${Math.max(1, persistenceMonths)}个月`,
      persistence: `${persistenceMonths}个月`,
      escalation: count >= 3 ? '持续出现' : '观察中',
      userImpact,
      evidenceCount: count,
      evidenceIds: sorted.slice(0, 6).map(e => e.id),
      confidence,
      // 高风险必须附带不确定性说明
      uncertainty: count < THRESHOLDS.pattern
        ? `基于 ${count} 条记录，样本有限，暂不构成稳定模式`
        : `基于 ${count} 条记录，仍需持续观察`,
    });
  }
  // 风险按严重度排序，保护信号单独返回
  const order = { high: 0, medium: 1, low: 2 };
  return {
    risk: signals.filter(s => s.type === 'risk').sort((a, b) => order[a.severity] - order[b.severity]),
    protective: signals.filter(s => s.type === 'protective'),
  };
}

/* ---------- Pattern 构建/更新（矛盾历史保留并链接） ---------- */
export function buildPatterns(events, prevPatterns = []) {
  const byType = {};
  for (const e of events) {
    if (!e.canonicalType) continue;
    (byType[e.canonicalType] = byType[e.canonicalType] || []).push(e);
  }
  const patterns = [];
  for (const [typeId, list] of Object.entries(byType)) {
    const def = CANONICAL_TYPES[typeId];
    if (!def || def.polarity === 'neutral') continue;
    const prev = prevPatterns.find(p => p.canonicalType === typeId) || {};
    const sorted = list.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const count = sorted.length;
    const status0 = patternStatus(count);
    const contradictions = (prev.contradictoryEventIds || []).length;
    const corrections = sorted.filter(e => e.edited).length;
    const confidence = computeConfidence({
      count, persistenceMonths: Math.max(1, monthsBetween(sorted[sorted.length - 1].date, sorted[0].date) + 1),
      contradictions, corrections, confirmed: prev.confirmedCount || 0,
    });
    const status = status0 === 'candidate_pattern' && confidence >= 0.7 ? 'validating' : status0;
    patterns.push({
      id: prev.id || 'pat_' + typeId,
      canonicalType: typeId,
      tagIds: def.tagIds,
      topic: def.topic,
      title: def.label,
      polarity: def.polarity,
      eventIds: sorted.map(e => e.id),
      occurrenceCount: count,
      firstSeen: sorted[sorted.length - 1].date,
      lastSeen: sorted[0].date,
      persistenceMonths: Math.max(1, monthsBetween(sorted[sorted.length - 1].date, sorted[0].date) + 1),
      confidence,
      contradictoryEventIds: prev.contradictoryEventIds || [], // 矛盾历史永不删除
      correctionHistory: prev.correctionHistory || [],
      confirmedCount: prev.confirmedCount || 0,
      status,
      duration: `${Math.max(1, monthsBetween(sorted[sorted.length - 1].date, sorted[0].date) + 1)}个月`,
      // 兼容旧 UI 字段
      evidenceIds: sorted.map(e => e.id),
      count,
      trend: prev.trend || (def.polarity === 'protective' ? '改善' : count >= 3 ? '关注' : '稳定'),
    });
  }
  return patterns;
}

/* ---------- 域层关联：canonical type / topic → 心理域（经 tagIds 归属推导） ---------- */
export function domainsOfType(typeId) {
  const def = CANONICAL_TYPES[typeId];
  if (!def) return [];
  const set = new Set();
  (def.tagIds || []).forEach(t => {
    const owner = Object.keys(DOMAINS).find(d => DOMAINS[d].includes(t));
    if (owner) set.add(owner);
  });
  return [...set];
}

export function domainsOfTopic(topic) {
  const set = new Set();
  Object.keys(CANONICAL_TYPES).forEach(id => {
    if (CANONICAL_TYPES[id].topic === topic) domainsOfType(id).forEach(d => set.add(d));
  });
  return [...set];
}

/* ---------- 关系状态推导（报告页 P11）：维度覆盖全部 14 心理域，由引擎从记录推导 ---------- */
// 每个维度挂接心理域（domains，完整域层体现）与可检测行为类型（types，当前引擎覆盖）；
// 规则：关联模式出现关注/上升 → 关注；关联保护性模式为改善 → 改善；无关联记录 → 稳定。
// 排序：状态权重降序（关注 > 改善 > 稳定），同权重按记录次数降序。
export const RELATIONSHIP_DIMENSIONS = [
  { label: '情绪安全感', domains: ['attachment', 'trust_jealousy', 'safety_control'],
    types: ['coercive_control'] },
  { label: '沟通', domains: ['responsiveness', 'demand_withdraw', 'gottman_interaction'],
    types: ['post_conflict_withdrawal', 'demand_pressure', 'responsiveness_behavior'] },
  { label: '陪伴', domains: ['conflict_repair'], types: ['plan_cancellation'] },
  { label: '承诺', domains: ['commitment_investment', 'boundaries_autonomy', 'compatibility'],
    types: ['promise_breach'] },
  { label: '冲突修复', domains: ['conflict_repair'], types: ['repair_behavior'] },
  { label: '认知与自我',
    domains: ['attribution', 'cognitive_mechanisms', 'self_development', 'individual_differences'],
    types: ['absolute_framing'] },
];

const STATE_WEIGHT = { 关注: 3, 改善: 2, 稳定: 1 };

export function deriveRelationshipState(patterns, events = []) {
  return RELATIONSHIP_DIMENSIONS
    .map(({ label, domains, types }) => {
      const related = patterns.filter(p => types.includes(p.canonicalType));
      let value = '稳定';
      if (related.some(p => p.trend === '关注' || p.trend === '上升')) value = '关注';
      else if (related.some(p => p.trend === '改善')) value = '改善';
      const count = events.filter(e => types.includes(e.canonicalType)).length;
      return { dimension: label, value, count, domains };
    })
    .sort((a, b) => (STATE_WEIGHT[b.value] - STATE_WEIGHT[a.value]) || (b.count - a.count));
}
