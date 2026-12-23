# Mirror AI — Demo Generation Prompt

你是一名资深产品设计师 + 前端工程师 + AI产品经理。请基于本目录中的 PRD、Design Tokens、Mock Data 与 `visual-reference.html`，生成一个可运行的 Mirror AI 移动端 Demo。

## 产品本质
Mirror AI 是单用户、私密、长期记忆型 Relationship Intelligence System。它不是情侣共同经营App，也不是普通情感聊天机器人。核心体验是：记录 → 理解 → Memory → Pattern → Reality Check → 长期报告。

## 必须遵守
1. 只服务单一用户，不增加伴侣授权、共同账户、共享Feed。
2. Memory观察周期至少一年。
3. 同主题出现≥3次才建立“待验证Pattern”；三次不是事实真值。
4. 新记录若与历史在事实/行为、心理/情绪逻辑、评价与可观察行为之间产生明显冲突，触发 Reality Check。
5. Reality Check 不指责用户，不直接判定伴侣撒谎，不诊断人格，不建议分手。
6. 所有AI结论必须能回溯到Evidence；没有证据就显示“暂未形成稳定模式”。
7. 风险洞察必须展示频率、持续时间、用户影响和不确定性。
8. 用户可以纠正AI抽取结果；纠正后更新Memory与Pattern confidence。
9. 不做“危险指数”大数字。
10. 视觉遵循暖白 + Lavender + Amber，克制、安静、有留白。

## 页面顺序
P01 Onboarding
P02 Relationship Setup
P03 Home
P04 Record
P05 Processing
P06 AI Insight
P07 Timeline
P08 Pattern Detail
P09 Reality Check
P10 Risk Insight
P11 Report
P12 Year Review
P13 Me & Privacy

## 核心Prototype
Onboarding → Setup → Home → Record → Processing → AI Insight
Insight → Timeline → Pattern Detail → Reality Check → Evidence
Home → Report → Year Review → Pattern Detail
Reality Check → Confirm / Correct / Not sure → Memory Update
Me → Privacy → Export / Delete / Memory Management

## 视觉规格
Frame 390×844；左右20；8pt spacing；radius 8/12/16/24；touch target ≥44；Bottom Nav 80。
Colors: #25232A #6F6A76 #FAF8F6 #FFFFFF #8B7CF6 #EEEAFE #D88A9A #D6A34A #6FA58A #C76B73。
Typography: Display 28/34, H1 24/30, H2 18/24, Body 16/24, Small 14/20, Caption 12/16, Button 15/20。

## Demo要求
优先保证交互链路完整，而不是堆砌页面。使用虚构数据。所有“AI”分析先用mock service模拟；代码结构必须让真实LLM/RAG服务以后可以替换。

最终目标：用户一眼理解 Mirror AI 是“长期观察关系”的产品，而不是 Chat UI。
