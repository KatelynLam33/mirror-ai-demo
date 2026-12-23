// 临时审计脚本：14 心理域标签层完整性核查（运行后可删除）
import {
  CANONICAL_TYPES, DOMAINS, BLOCKED_TERMS,
  DOMAIN_GROUPS, DOMAIN_META, TAG_LABELS,
} from '../src/ai/ontology.js';

const entries = Object.entries(DOMAINS).flatMap(([d, tags]) => tags.map(t => [t, d]));
const tagToDomains = {};
entries.forEach(([t, d]) => { (tagToDomains[t] = tagToDomains[t] || []).push(d); });

const totalTags = entries.length;
const uniqueTags = Object.keys(tagToDomains).length;
const dupes = Object.entries(tagToDomains).filter(([, ds]) => ds.length > 1);

const usedTags = new Set(Object.values(CANONICAL_TYPES).flatMap(c => c.tagIds || []));
const missing = [...usedTags].filter(t => !tagToDomains[t]);           // canonical 引用但域层不存在
const unused = uniqueTags - [...usedTags].filter(t => tagToDomains[t]).length; // 域层存在但未被引用（数量）

const domainStats = Object.entries(DOMAINS).map(([d, tags]) => {
  const used = tags.filter(t => usedTags.has(t)).length;
  return { domain: d, tags: tags.length, used };
});
const deadDomains = domainStats.filter(s => s.used === 0);

console.log(`域数量: ${Object.keys(DOMAINS).length}`);
console.log(`标签总数(含重复): ${totalTags}, 去重后: ${uniqueTags}`);
console.log(`\n[1] 跨域重复标签:`);
dupes.length ? dupes.forEach(([t, ds]) => console.log(`  ${t} -> ${ds.join(', ')}`)) : console.log('  无');
console.log(`\n[2] canonical type 引用但域层不存在的标签:`);
missing.length ? missing.forEach(t => console.log(`  ${t}`)) : console.log('  无（引用完整）');
console.log(`\n[3] 各域标签数 / 被引擎引用数:`);
domainStats.forEach(s => console.log(`  ${s.domain}: ${s.tags} tags, ${s.used} used`));
console.log(`\n[4] 零引用域（演示引擎未触达）:`);
deadDomains.length ? deadDomains.forEach(s => console.log(`  ${s.domain} (${s.tags} tags)`)) : console.log('  无');
console.log(`\n[5] 域层存在但未被任何 canonical type 引用的标签数: ${unused}`);
console.log(`\n[6] BLOCKED_TERMS 数量: ${BLOCKED_TERMS.length}`);

// [7] 分类层完整性：每个域归属有效分类；每个标签有中文名
const badGroup = Object.entries(DOMAIN_META).filter(([d, m]) => !DOMAIN_GROUPS[m.group] || !DOMAINS[d]);
const noLabel = Object.keys(tagToDomains).filter(t => !TAG_LABELS[t]);
const metaMissing = Object.keys(DOMAINS).filter(d => !DOMAIN_META[d]);
console.log(`\n[7] 分类层完整性:`);
console.log(`  域归属异常: ${badGroup.length ? badGroup.map(([d]) => d).join(', ') : '无'}`);
console.log(`  缺 DOMAIN_META 的域: ${metaMissing.length ? metaMissing.join(', ') : '无'}`);
console.log(`  缺中文标签的标签: ${noLabel.length ? noLabel.join(', ') : `无（${Object.keys(TAG_LABELS).length}/${uniqueTags} 全覆盖）`}`);
