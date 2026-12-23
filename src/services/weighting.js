// ---------------------------------------------------------------------------
// Mirror AI — Content Quality & Memory Weighting Engine（纯函数，无 UI 依赖）
//
// 内容权重 ≠ 关系风险。权重决定历史文本的保留策略；风险由上下文行为证据独立计算。
//
// 判定矩阵（character_count × extracted_tag_count）：
//   <=50 字 & <=1 标签  → LOW    · COMPRESSED（不立即删原文，留待三个月回顾）
//   <=50 字 & >=2 标签  → MEDIUM · 用户选择（KEEP_FULL / KEEP_COMPRESSED）
//   >50 字  & <=1 标签  → MEDIUM · FULL（不压缩）
//   >50 字  & >=2 标签  → HIGH   · FULL
//
// 已确认的规格留白处理：
// - 0 个标签与 1 个标签同档（归入 LOW 一侧）；
// - tag_types / evidence_density / relationship_domain_count 仅记录，不参与判定；
// - 演示数据允许立即触发三个月回顾。
// ---------------------------------------------------------------------------

import { monthsBetween } from './ontology.js';

export const SHORT_TEXT_THRESHOLD = 50;
export const REVIEW_MIN_MONTHS = 3;

// 规格原文文案
export const WEIGHT_PROMPT_TEXT = '这条记录包含多个关系信号，你希望保留完整记录还是简化记录？';
export const REVIEW_PROMPT_TEXT =
  '你已经记录了3个月。部分早期记录属于低权重内容，对长期分析的贡献较低。' +
  '你可以选择将这些记录简化，以减少长期保存的完整文本。';

export const WEIGHT_LABEL = { LOW: '低', MEDIUM: '中', HIGH: '高' };

/**
 * 内容权重判定。
 * tagTypes / evidenceDensity / relationshipDomainCount 当前仅透传记录，不参与判定（预留维度）。
 */
export function computeContentWeight({
  characterCount, tagCount,
  tagTypes = [], evidenceDensity = null, relationshipDomainCount = null,
}) {
  const short = characterCount <= SHORT_TEXT_THRESHOLD;
  const single = tagCount <= 1; // 0 与 1 同档
  if (short && single) return { weight: 'LOW', storageMode: 'COMPRESSED', needsPrompt: false };
  if (short) return { weight: 'MEDIUM', storageMode: 'USER_CHOICE', needsPrompt: true };
  if (single) return { weight: 'MEDIUM', storageMode: 'FULL', needsPrompt: false };
  return { weight: 'HIGH', storageMode: 'FULL', needsPrompt: false };
}

/** 事件的抽取标签数：去重后的行为标签 ID 数（情绪为独立轴，不计入） */
export function tagCountOf(event) {
  return new Set(event.tags || []).size;
}

/** 为缺失权重字段的历史事件回填（回填默认 KEEP_FULL，不压缩、不删除原文） */
export function backfillEventWeight(e) {
  if (e.contentWeight) return e;
  const characterCount = (e.rawText || e.title || '').length;
  const r = computeContentWeight({ characterCount, tagCount: tagCountOf(e) });
  return {
    ...e,
    contentWeight: r.weight,
    // 历史记录不补弹询问：需选择的 MEDIUM 一律按保留完整处理
    storageMode: r.storageMode === 'USER_CHOICE' ? 'FULL' : r.storageMode,
    compressed: false,
  };
}

/** 符合压缩条件的 LOW 记录：低权重 + 未压缩 + 原文仍在 + 未被用户显式保留 */
export function lowWeightEligible(events) {
  return events.filter(e =>
    e.contentWeight === 'LOW' && !e.compressed && !e.reviewKept && (e.rawText || '').trim());
}

/** 三个月回顾触发：记录跨度 >= 3 个月 且 存在可压缩的低权重原文记录 且 用户未处理过 */
export function shouldShowReview(events, dataReview) {
  if (!events.length || (dataReview && dataReview.status)) return false;
  const earliest = events.map(e => e.date).sort()[0];
  if (monthsBetween(earliest, new Date().toISOString().slice(0, 10)) < REVIEW_MIN_MONTHS) return false;
  return lowWeightEligible(events).length > 0;
}

/**
 * 压缩执行（仅经用户明确选择后调用）：保留时间戳/摘要/标签/模式关联/置信度快照，
 * 从长期活跃记忆层移除 rawText。压缩记录仍是可检索的结构化证据，模式历史不断裂。
 */
export function compressEvent(e, patternConfidence = null) {
  return {
    ...e,
    rawText: null,
    compressed: true,
    storageMode: 'COMPRESSED',
    eventSummary: e.title,
    confidenceSnapshot: patternConfidence,
    compressedAt: new Date().toISOString(),
  };
}
