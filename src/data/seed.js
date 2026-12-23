// Seed data — 实体遵循 Relationship Ontology 规格：
// Event / Pattern / RealityCheck / Signal（patterns 与 signals 由引擎从事件推导，见 store）

export const SEED = {
  onboarded: false,
  relationship: {
    start: '2024-03',
    stage: '恋爱中',
    concern: '',
    observedDays: 312,
    nickname: '小沐',
  },
  // Event: id, date, rawText, title, topic, canonicalType, emotion[], tags, source, createdAt, edited?
  events: [
    {
      id: 'e1', date: '2026-08-10', title: '临时取消约会', topic: '陪伴',
      canonicalType: 'plan_cancellation', emotion: ['失望'],
      rawText: '约好了7点吃饭，6点半说临时加班，这个月第二次临时取消。',
      tags: ['expectation_conflict'], source: 'user', createdAt: '2026-08-10T21:12:00',
      sticker: 'emotion_04',
    },
    {
      id: 'e0', date: '2026-08-05', title: '“其实他从来不会冷处理”', topic: '沟通',
      canonicalType: null, emotion: ['矛盾'],
      rawText: '其实他从来不会冷处理，只是最近比较忙。',
      tags: ['idealization', 'overgeneralization'], source: 'user', createdAt: '2026-08-05T22:40:00',
      rcId: 'rc1', sticker: 'emotion_16',
    },
    {
      id: 'e8', date: '2026-07-20', title: '吵架后他主动道歉并提出补救', topic: '冲突修复',
      canonicalType: 'repair_behavior', emotion: ['平静'],
      rawText: '上次争吵后，他第二天主动道歉，并提出这周末补一次约会。',
      tags: ['apology', 'accountability'], source: 'user', createdAt: '2026-07-20T21:05:00',
      sticker: 'emotion_09',
    },
    { id: 'e2', date: '2026-06-08', title: '冲突后再次减少沟通', topic: '沟通', canonicalType: 'post_conflict_withdrawal', emotion: ['不安'], rawText: '', tags: ['withdrawal', 'avoidance'], source: 'user', createdAt: '2026-06-08T23:05:00' },
    { id: 'e3', date: '2026-04-27', title: '说会解释但没有后续', topic: '承诺', canonicalType: 'promise_breach', emotion: ['失望'], rawText: '', tags: ['trust_violation'], source: 'user', createdAt: '2026-04-27T21:30:00' },
    { id: 'e4', date: '2026-03-11', title: '再次临时改变计划', topic: '陪伴', canonicalType: 'plan_cancellation', emotion: ['失望'], rawText: '', tags: ['expectation_conflict'], source: 'user', createdAt: '2026-03-11T20:18:00' },
    { id: 'e5', date: '2026-01-15', title: '冲突后超过一天没沟通', topic: '沟通', canonicalType: 'post_conflict_withdrawal', emotion: ['焦虑'], rawText: '', tags: ['withdrawal', 'delayed_response'], source: 'user', createdAt: '2026-01-15T22:02:00' },
    { id: 'e6', date: '2025-11-02', title: '答应的事没有做到', topic: '承诺', canonicalType: 'promise_breach', emotion: ['委屈'], rawText: '', tags: ['trust_violation'], source: 'user', createdAt: '2025-11-02T21:47:00' },
    { id: 'e7', date: '2025-09-18', title: '临时取消约会', topic: '陪伴', canonicalType: 'plan_cancellation', emotion: ['失望'], rawText: '', tags: ['expectation_conflict'], source: 'user', createdAt: '2025-09-18T20:33:00' },
  ],
  // RealityCheck: id, triggerType, relatedPatternId, currentEvidenceId,
  // supportingEventIds[], contradictingEventIds[], confidence, userAction, resolutionNote
  realityChecks: [
    {
      id: 'rc1', triggerType: 'idealization_gap', relatedPatternId: 'pat_post_conflict_withdrawal',
      currentEvidenceId: 'e0', supportingEventIds: ['e5', 'e2', 'e3'], contradictingEventIds: ['e0'],
      confidence: 0.62, userAction: null, resolutionNote: null,
    },
  ],
  // patterns / signals / relationshipState 不再静态存储，由本体引擎从 events 推导（见 store.jsx）
  patterns: [],
  signals: { risk: [], protective: [] },
};

export const STORAGE_KEY = 'mirror-ai-v2';
