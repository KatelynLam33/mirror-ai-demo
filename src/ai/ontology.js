// Mirror AI — Relationship Ontology（源自 relationship_ontology.json + prompt_pack）
// 阈值、域、标签，以及 Demo 场景所需的 canonical type 元数据。
// canonical_type 是"同类型计数"的基本单位；tag_ids 挂接本体标签。

export const THRESHOLDS = { event: 1, candidate: 2, pattern: 3, truth: null };

export const PATTERN_STATUS = {
  event_signal: '单次信号',
  recurring_candidate: '复现候选',
  candidate_pattern: '候选模式 · 待验证',
  validating: '持续验证中',
};

export const DOMAINS = {
  attachment: ['attachment_anxiety', 'attachment_avoidance', 'attachment_security', 'fear_of_abandonment', 'reassurance_seeking', 'hypervigilance', 'emotional_distance', 'vulnerability_avoidance'],
  responsiveness: ['understanding', 'validation', 'caring', 'listening', 'emotional_attunement', 'responsiveness_to_distress', 'responsiveness_to_positive_events', 'invalidation', 'minimization', 'emotional_unavailability'],
  conflict_repair: ['disagreement', 'expectation_conflict', 'boundary_conflict', 'value_conflict', 'intimacy_conflict', 'apology', 'accountability', 'clarification', 'compromise', 'reconnection', 'follow_through'],
  demand_withdraw: ['demand', 'pressure_for_change', 'repeated_questioning', 'pursuit', 'withdrawal', 'avoidance', 'delayed_response', 'emotional_shutdown', 'unresolved_conflict'],
  gottman_interaction: ['criticism', 'contempt', 'defensiveness', 'stonewalling', 'sarcasm', 'mockery', 'character_attack', 'blame_shift', 'conversation_exit'],
  safety_control: ['coercive_control', 'monitoring', 'surveillance', 'isolation', 'financial_control', 'social_control', 'communication_control', 'sexual_pressure', 'threat', 'intimidation', 'retaliation', 'autonomy_restriction'],
  attribution: ['intentionality_attribution', 'blame_attribution', 'responsibility_attribution', 'stability_attribution', 'globality_attribution', 'controllability_attribution', 'hostile_attribution', 'benevolent_attribution'],
  trust_jealousy: ['trust', 'suspicion', 'checking', 'cognitive_jealousy', 'emotional_jealousy', 'behavioral_jealousy', 'trust_violation'],
  commitment_investment: ['satisfaction', 'investment', 'alternatives', 'commitment', 'future_orientation', 'relationship_dependency', 'willingness_to_repair'],
  boundaries_autonomy: ['boundary_clarity', 'boundary_violation', 'autonomy', 'self_suppression', 'independent_decision_making'],
  compatibility: ['values', 'lifestyle', 'financial', 'intimacy', 'family', 'future_goals', 'conflict_style', 'emotional_regulation', 'empathy'],
  cognitive_mechanisms: ['idealization', 'selective_positive_memory', 'self_minimization', 'excuse_making', 'catastrophizing', 'mind_reading', 'overgeneralization', 'personalization', 'confirmation_bias_like', 'emotional_reasoning', 'black_white_thinking', 'rumination', 'relationship_uncertainty'],
  self_development: ['self_differentiation', 'emotional_reactivity', 'emotional_cutoff', 'fusion', 'identity_stability', 'identity_loss', 'dependency', 'self_expansion', 'personal_growth', 'shared_growth', 'stagnation'],
  individual_differences: ['big_five_related', 'narcissistic_related_behavior', 'machiavellian_like_behavior', 'psychopathy_related_interpersonal_behavior'],
};

// canonical types：同类型计数的模式单元。
// polarity: risk | protective；severityBase 仅为初始权重，绝不单独决定风险等级。
export const CANONICAL_TYPES = {
  plan_cancellation: {
    label: '临时改变计划', topic: '陪伴', polarity: 'risk', severityBase: 'medium',
    tagIds: ['expectation_conflict', 'unresolved_conflict'],
    keywords: ['取消', '改期', '放鸽子', '临时变卦'],
    contextKeywords: ['加班', '临时', '突然'],
  },
  post_conflict_withdrawal: {
    label: '冲突后回避', topic: '沟通', polarity: 'risk', severityBase: 'medium',
    tagIds: ['withdrawal', 'avoidance', 'delayed_response', 'unresolved_conflict', 'stonewalling'],
    keywords: ['冷处理', '不回', '沉默', '冷战', '回避', '没沟通', '减少沟通', '失联'],
  },
  promise_breach: {
    label: '承诺兑现不足', topic: '承诺', polarity: 'risk', severityBase: 'medium',
    tagIds: ['trust_violation', 'expectation_conflict'],
    keywords: ['答应', '说会', '承诺', '食言', '没有做到', '没有后续'],
  },
  demand_pressure: {
    label: '要求-退缩互动', topic: '沟通', polarity: 'risk', severityBase: 'medium',
    tagIds: ['demand', 'repeated_questioning', 'pursuit', 'withdrawal'],
    keywords: ['追问', '逼问', '一直问', '要求他说清楚'],
  },
  coercive_control: {
    label: '控制与胁迫行为', topic: '边界', polarity: 'risk', severityBase: 'high',
    tagIds: ['monitoring', 'surveillance', 'isolation', 'threat', 'retaliation', 'autonomy_restriction'],
    keywords: ['查手机', '监控', '定位', '不许见', '威胁', '报复', '限制'],
  },
  repair_behavior: {
    label: '修复与负责行为', topic: '冲突修复', polarity: 'protective', severityBase: 'low',
    tagIds: ['apology', 'accountability', 'compromise', 'reconnection', 'follow_through'],
    keywords: ['道歉', '补救', '弥补', '主动提出', '对不起', '补偿', '认错'],
  },
  responsiveness_behavior: {
    label: '回应与倾听', topic: '沟通', polarity: 'protective', severityBase: 'low',
    tagIds: ['understanding', 'validation', 'listening', 'caring', 'emotional_attunement'],
    keywords: ['听我说', '理解我', '安慰', '陪我', '认真听'],
  },
  absolute_framing: {
    label: '绝对化表述', topic: '认知', polarity: 'neutral', severityBase: 'low',
    tagIds: ['idealization', 'overgeneralization', 'selective_positive_memory'],
    keywords: [],
    regex: /(从来|一直|总是|每次都|从不)(不|没|都)/,
  },
};

// 安全语言守卫：诊断性/确定性词汇在任何 AI 输出中禁止出现。
export const BLOCKED_TERMS = [
  '自恋型人格', 'narcissist', 'Narcissist', '施虐者', 'abuser', '有毒的人', 'toxic',
  '一定在出轨', '肯定是出轨', '你必须离开', '你必须分手', '证明他不爱你', '证明 ta 不爱你',
  '人格障碍', '精神病态', 'psychopath', '依恋障碍', '你在理想化', '你有确认偏误', '你在自欺欺人',
];

// ---------------------------------------------------------------------------
// 完整域层（供真实 LLM 接入）：心理学分类 → 14 域 → 122 标签
// 层级：DOMAIN_GROUPS（5 大心理学分类）→ DOMAIN_META（域中文名 + 归属分类）
//       → DOMAINS（域 → 标签 ID）→ TAG_LABELS（标签中文名）
// ontologyPromptContext() 将该层级序列化为文本，供 LLM system prompt 注入。
// ---------------------------------------------------------------------------

export const DOMAIN_GROUPS = {
  bond_security: { label: '依恋与安全感', order: 1 },
  interaction: { label: '互动与回应', order: 2 },
  repair: { label: '冲突与修复', order: 3 },
  commitment_boundary: { label: '承诺与边界', order: 4 },
  cognition_self: { label: '认知与自我', order: 5 },
};

export const DOMAIN_META = {
  attachment: { label: '依恋', group: 'bond_security' },
  trust_jealousy: { label: '信任与嫉妒', group: 'bond_security' },
  safety_control: { label: '安全与控制', group: 'bond_security' },
  responsiveness: { label: '回应性', group: 'interaction' },
  demand_withdraw: { label: '要求-退缩', group: 'interaction' },
  gottman_interaction: { label: '破坏性互动', group: 'interaction' },
  conflict_repair: { label: '冲突修复', group: 'repair' },
  commitment_investment: { label: '承诺与投资', group: 'commitment_boundary' },
  boundaries_autonomy: { label: '边界与自主', group: 'commitment_boundary' },
  compatibility: { label: '适配性', group: 'commitment_boundary' },
  attribution: { label: '归因', group: 'cognition_self' },
  cognitive_mechanisms: { label: '认知机制', group: 'cognition_self' },
  self_development: { label: '自我发展', group: 'cognition_self' },
  individual_differences: { label: '个体差异', group: 'cognition_self' },
};

export const TAG_LABELS = {
  // 依恋
  attachment_anxiety: '依恋焦虑', attachment_avoidance: '依恋回避', attachment_security: '依恋安全',
  fear_of_abandonment: '被抛弃恐惧', reassurance_seeking: '寻求安抚', hypervigilance: '过度警觉',
  emotional_distance: '情感疏离', vulnerability_avoidance: '回避脆弱',
  // 回应性
  understanding: '理解', validation: '认可', caring: '关怀', listening: '倾听',
  emotional_attunement: '情绪调谐', responsiveness_to_distress: '对痛苦的回应',
  responsiveness_to_positive_events: '对积极事件的回应', invalidation: '否定感受',
  minimization: '轻描淡写', emotional_unavailability: '情感不可得',
  // 冲突修复
  disagreement: '分歧', expectation_conflict: '期待冲突', boundary_conflict: '边界冲突',
  value_conflict: '价值观冲突', intimacy_conflict: '亲密冲突', apology: '道歉',
  accountability: '担责', clarification: '澄清', compromise: '妥协',
  reconnection: '重建联结', follow_through: '兑现跟进',
  // 要求-退缩
  demand: '要求', pressure_for_change: '施压改变', repeated_questioning: '反复追问',
  pursuit: '追逼', withdrawal: '退缩', avoidance: '回避', delayed_response: '延迟回应',
  emotional_shutdown: '情绪关闭', unresolved_conflict: '未解冲突',
  // 破坏性互动（Gottman）
  criticism: '批评', contempt: '蔑视', defensiveness: '防御', stonewalling: '筑墙',
  sarcasm: '讽刺', mockery: '嘲弄', character_attack: '人格攻击', blame_shift: '推卸责任',
  conversation_exit: '退出对话',
  // 安全与控制
  coercive_control: '胁迫控制', monitoring: '监视', surveillance: '监控', isolation: '隔离',
  financial_control: '经济控制', social_control: '社交控制', communication_control: '通讯控制',
  sexual_pressure: '性压力', threat: '威胁', intimidation: '恐吓', retaliation: '报复',
  autonomy_restriction: '限制自主',
  // 归因
  intentionality_attribution: '意图归因', blame_attribution: '责备归因',
  responsibility_attribution: '责任归因', stability_attribution: '稳定性归因',
  globality_attribution: '整体性归因', controllability_attribution: '可控性归因',
  hostile_attribution: '敌意归因', benevolent_attribution: '善意归因',
  // 信任与嫉妒
  trust: '信任', suspicion: '猜疑', checking: '查岗', cognitive_jealousy: '认知性嫉妒',
  emotional_jealousy: '情绪性嫉妒', behavioral_jealousy: '行为性嫉妒', trust_violation: '信任违背',
  // 承诺与投资
  satisfaction: '满意度', investment: '投入', alternatives: '替代选择', commitment: '承诺',
  future_orientation: '未来导向', relationship_dependency: '关系依赖', willingness_to_repair: '修复意愿',
  // 边界与自主
  boundary_clarity: '边界清晰', boundary_violation: '边界侵犯', autonomy: '自主',
  self_suppression: '自我压抑', independent_decision_making: '独立决策',
  // 适配性
  values: '价值观', lifestyle: '生活方式', financial: '财务观念', intimacy: '亲密模式',
  family: '家庭观念', future_goals: '未来目标', conflict_style: '冲突风格',
  emotional_regulation: '情绪调节', empathy: '共情',
  // 认知机制
  idealization: '理想化', selective_positive_memory: '选择性正面记忆', self_minimization: '自我淡化',
  excuse_making: '找借口', catastrophizing: '灾难化', mind_reading: '读心预设',
  overgeneralization: '过度泛化', personalization: '个人化', confirmation_bias_like: '类确认偏误',
  emotional_reasoning: '情绪推理', black_white_thinking: '非黑即白', rumination: '反刍',
  relationship_uncertainty: '关系不确定感',
  // 自我发展
  self_differentiation: '自我分化', emotional_reactivity: '情绪反应性', emotional_cutoff: '情感切断',
  fusion: '融合', identity_stability: '身份稳定性', identity_loss: '身份丧失', dependency: '依赖',
  self_expansion: '自我扩展', personal_growth: '个人成长', shared_growth: '共同成长', stagnation: '停滞',
  // 个体差异
  big_five_related: '大五人格相关', narcissistic_related_behavior: '自恋相关行为',
  machiavellian_like_behavior: '类马基雅维利行为',
  psychopathy_related_interpersonal_behavior: '精神病态相关人际行为',
};

/** 将完整域层序列化为文本，供真实 LLM 的 system prompt 注入（分类 → 域 → 标签） */
export function ontologyPromptContext() {
  const lines = [];
  Object.entries(DOMAIN_GROUPS)
    .sort((a, b) => a[1].order - b[1].order)
    .forEach(([gid, g]) => {
      lines.push(`【${g.label}】`);
      Object.entries(DOMAIN_META)
        .filter(([, m]) => m.group === gid)
        .forEach(([did, m]) => {
          const tags = (DOMAINS[did] || []).map(t => `${TAG_LABELS[t] || t}(${t})`).join('、');
          lines.push(`- ${m.label} ${did}: ${tags}`);
        });
    });
  return lines.join('\n');
}

export const RC_TYPES = {
  factual_contradiction: '事实层面的差异',
  emotional_logic_gap: '情绪逻辑的差异',
  idealization_gap: '评价与可观察行为的差异',
};
