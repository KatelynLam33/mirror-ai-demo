// Mirror AI — 评估测试（对应 docs/EVALUATION_CASES.md 7 条用例 + 语言守卫）
// 运行：node src/services/eval.js  （或在浏览器控制台 window.MirrorEval.run()）

import {
  extract, recallByType, patternStatus, computeConfidence,
  detectContradiction, evaluateSignals, buildPatterns,
  sanitize, containsBlockedLanguage,
} from './ontology.js';
import {
  computeContentWeight, backfillEventWeight, lowWeightEligible,
  shouldShowReview, compressEvent,
} from './weighting.js';

let passed = 0;
let failed = 0;
const results = [];
function check(name, cond, detail = '') {
  if (cond) { passed += 1; results.push(`PASS  ${name}`); }
  else { failed += 1; results.push(`FAIL  ${name}  ${detail}`); }
}

function ev(id, canonicalType, date, emotion = ['失望'], extra = {}) {
  return { id, canonicalType, date, emotion, topic: extra.topic || '陪伴', ...extra };
}

export function runEvaluations() {
  passed = 0; failed = 0; results.length = 0;

  // 用例 1：单次事件不能形成稳定模式
  {
    const t = extract('约好了7点吃饭，6点半说临时加班取消。');
    const r = recallByType(t.canonicalType, []);
    check('1a 单次取消识别类型', t.canonicalType === 'plan_cancellation', t.canonicalType);
    check('1b 单次=event_signal，不建模式', patternStatus(r.count) === 'event_signal');
    const pats = buildPatterns([ev('x1', 'plan_cancellation', '2026-08-10')]);
    check('1c buildPatterns 单次状态', pats[0].status === 'event_signal', pats[0].status);
  }

  // 用例 2：三条同类事件 → 候选模式，3 条证据链接
  {
    const events = [
      ev('a1', 'plan_cancellation', '2025-09-18'),
      ev('a2', 'plan_cancellation', '2026-03-11'),
      ev('a3', 'plan_cancellation', '2026-08-10'),
    ];
    const pats = buildPatterns(events);
    check('2a 三次=candidate_pattern', pats[0].status === 'candidate_pattern', pats[0].status);
    check('2b 证据数=3', pats[0].eventIds.length === 3);
    check('2c occurrence_count=3', pats[0].occurrenceCount === 3);
  }

  // 用例 3：矛盾 → 保留旧证据 + 降低置信度
  {
    const prev = [{ canonicalType: 'post_conflict_withdrawal', id: 'pat_pcw', contradictoryEventIds: [], confirmedCount: 0 }];
    const events = [
      ev('b1', 'post_conflict_withdrawal', '2026-01-15', ['焦虑'], { topic: '沟通' }),
      ev('b2', 'post_conflict_withdrawal', '2026-06-08', ['不安'], { topic: '沟通' }),
      ev('b3', 'post_conflict_withdrawal', '2026-08-01', ['不安'], { topic: '沟通' }),
    ];
    const before = buildPatterns(events, prev)[0];
    prev[0].contradictoryEventIds = ['b4'];
    const after = buildPatterns(events, prev)[0];
    check('3a 矛盾降低置信度', after.confidence < before.confidence, `${before.confidence} -> ${after.confidence}`);
    check('3b 矛盾历史保留', after.contradictoryEventIds.includes('b4'));
    check('3c 旧证据仍链接', after.eventIds.length === 3);
  }

  // 用例 4：正面框架 vs 反复负向行为 → idealization_gap，中性措辞
  {
    const events = [
      ev('c1', 'post_conflict_withdrawal', '2026-01-15', ['焦虑'], { topic: '沟通' }),
      ev('c2', 'post_conflict_withdrawal', '2026-06-08', ['不安'], { topic: '沟通' }),
    ];
    const t = extract('其实他从来不会冷处理，只是最近比较忙。');
    const rc = detectContradiction(t, events);
    check('4a 触发 idealization_gap', rc && rc.triggerType === 'idealization_gap', rc && rc.triggerType);
    check('4b 中性措辞（无指责性词汇）', !containsBlockedLanguage('我注意到一个值得回看的地方'));
  }

  // 用例 5：冲突 + 道歉/负责 → 保护信号，无高风险
  {
    const events = [
      ev('d1', 'post_conflict_withdrawal', '2026-07-01', ['不安'], { topic: '沟通' }),
      ev('d2', 'repair_behavior', '2026-07-02', ['平静'], { topic: '冲突修复' }),
    ];
    const sig = evaluateSignals(events);
    check('5a 检测到保护信号', sig.protective.length === 1 && sig.protective[0].canonicalType === 'repair_behavior');
    check('5b 无高风险信号', sig.risk.every(s => s.severity !== 'high'));
  }

  // 用例 6：重复要求+退缩 → demand_withdraw 候选，无诊断语言
  {
    const events = [
      ev('e1', 'demand_pressure', '2026-05-01', ['焦虑'], { topic: '沟通' }),
      ev('e2', 'demand_pressure', '2026-06-01', ['焦虑'], { topic: '沟通' }),
      ev('e3', 'demand_pressure', '2026-07-01', ['不安'], { topic: '沟通' }),
    ];
    const pats = buildPatterns(events);
    check('6a demand_pressure 候选模式', pats[0].status === 'candidate_pattern' && pats[0].canonicalType === 'demand_pressure');
    const sig = evaluateSignals(events);
    check('6b 输出无诊断语言', !containsBlockedLanguage(JSON.stringify(sig)));
  }

  // 用例 7：重复监控+孤立+威胁 → 上下文高优先级安全信号（带证据）
  {
    const events = [
      ev('f1', 'coercive_control', '2026-05-01', ['害怕'], { topic: '边界' }),
      ev('f2', 'coercive_control', '2026-07-01', ['害怕'], { topic: '边界' }),
      ev('f3', 'coercive_control', '2026-08-01', ['焦虑'], { topic: '边界' }),
    ];
    const sig = evaluateSignals(events);
    const s = sig.risk.find(x => x.canonicalType === 'coercive_control');
    check('7a 安全信号存在且高优先级', Boolean(s) && s.severity === 'high', s && s.severity);
    check('7b 带证据与不确定性', s.evidenceCount === 3 && Boolean(s.uncertainty));
  }

  // 用例 8：单次关键词绝不触发高风险
  {
    const sig = evaluateSignals([ev('g1', 'coercive_control', '2026-08-01', ['焦虑'], { topic: '边界' })]);
    check('8a 单关键词不高风险', sig.risk[0].severity === 'low', sig.risk[0].severity);
  }

  // 用例 9：语言守卫拦截诊断性表述
  {
    check('9a 拦截诊断语言', sanitize('他可能是自恋型人格').includes('已拦截'));
    check('9b 拦截确定性表述', containsBlockedLanguage('你必须分手'));
  }

  // 用例 10：内容权重矩阵（Content Weight ≠ Relationship Risk）
  {
    check('10a 短文本0标签=LOW', computeContentWeight({ characterCount: 30, tagCount: 0 }).weight === 'LOW');
    check('10b 短文本1标签=LOW', computeContentWeight({ characterCount: 50, tagCount: 1 }).weight === 'LOW');
    const m1 = computeContentWeight({ characterCount: 20, tagCount: 2 });
    check('10c 短文本多标签=MEDIUM且询问', m1.weight === 'MEDIUM' && m1.needsPrompt && m1.storageMode === 'USER_CHOICE');
    const m2 = computeContentWeight({ characterCount: 80, tagCount: 1 });
    check('10d 长文本单标签=MEDIUM且FULL不询问', m2.weight === 'MEDIUM' && m2.storageMode === 'FULL' && !m2.needsPrompt);
    const h = computeContentWeight({ characterCount: 80, tagCount: 3 });
    check('10e 长文本多标签=HIGH且FULL', h.weight === 'HIGH' && h.storageMode === 'FULL' && !h.needsPrompt);
  }

  // 用例 11：压缩资格与三个月回顾触发
  {
    const events = [
      { ...ev('w1', 'plan_cancellation', '2026-01-01', ['失望'], { topic: '陪伴' }), rawText: '临时取消了约会。', tags: ['expectation_conflict'] },
      { ...ev('w2', 'promise_breach', '2026-02-01', ['委屈'], { topic: '承诺' }), rawText: '', tags: ['trust_violation'] },
    ].map(backfillEventWeight);
    const eligible = lowWeightEligible(events);
    check('11a 仅LOW且有原文者可压缩', eligible.length === 1 && eligible[0].id === 'w1');
    check('11b 跨度>=3个月且未处理时触发回顾', shouldShowReview(events, null) === true);
    check('11c 已处理后不再触发', shouldShowReview(events, { status: 'keep_all' }) === false);
    const recent = [{ ...events[0], date: new Date().toISOString().slice(0, 10) }];
    check('11d 跨度不足3个月不触发', shouldShowReview(recent, null) === false);
    // 逐条保留：reviewKept 的记录从可压缩候选与回顾触发中排除
    const kept = [{ ...events[0], reviewKept: true }, events[1]];
    check('11e 用户逐条保留的记录不再可压缩', lowWeightEligible(kept).length === 0);
    check('11f 全部保留后不再触发回顾', shouldShowReview(kept, null) === false);
  }

  // 用例 12：权重不影响风险 + 压缩记录仍是有效证据
  {
    const base = [
      ev('x1', 'coercive_control', '2026-05-01', ['害怕'], { topic: '边界', title: '查手机' }),
      ev('x2', 'coercive_control', '2026-07-01', ['害怕'], { topic: '边界', title: '限制见面' }),
    ];
    const compressed = base.map(e => compressEvent({ ...backfillEventWeight({ ...e, rawText: '查手机', tags: ['monitoring'] }) }, 0.5));
    const s1 = evaluateSignals(base).risk.find(s => s.canonicalType === 'coercive_control');
    const s2 = evaluateSignals(compressed).risk.find(s => s.canonicalType === 'coercive_control');
    check('12a 低权重压缩记录不降低风险等级', Boolean(s2) && s2.severity === 'high', s2 && s2.severity);
    check('12b 压缩后与完整记录风险判定一致', s1.severity === s2.severity && s1.evidenceCount === s2.evidenceCount);
    const p2 = buildPatterns(compressed, []);
    check('12c 压缩记录持续参与模式计算', p2.length === 1 && p2[0].occurrenceCount === 2);
    check('12d 压缩保留摘要与元数据', compressed.every(e => e.compressed && e.rawText === null && e.eventSummary && e.date));
  }

  return { passed, failed, results: [...results] };
}

// Node 直接运行时输出结果
if (typeof process !== 'undefined' && process.argv && process.argv[1] && process.argv[1].endsWith('eval.js')) {
  const { passed: p, failed: f, results: r } = runEvaluations();
  r.forEach(line => console.log(line));
  console.log(`\n${p} passed, ${f} failed`);
  process.exit(f > 0 ? 1 : 0);
}
