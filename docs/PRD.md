# Mirror AI Demo Engineering PRD

## 1. North Star
Relationship Clarity：用户是否因为长期记录与证据回看而更清楚地理解关系与自己。

## 2. Data model
### Event
id, date, rawText, topic, emotion[], need, behavior, impact, source, createdAt
### Pattern
id, topic, title, evidenceIds[], firstSeen, lastSeen, count, confidence, trend, status
### RealityCheck
id, patternId, currentEvidenceId, historicalEvidenceIds[], type, confidence, userFeedback
### RelationshipState
communication, companionship, commitment, conflictRepair, emotionalSafety, updatedAt

## 3. Pattern rule
count < 3 => no stable pattern
count = 3 => candidate pattern
count > 3 => continuously validate
contradiction => reduce confidence, never force classification

## 4. Reality Check types
- FACTUAL_CONTRADICTION
- EMOTIONAL_LOGIC_GAP
- IDEALIZATION_GAP

## 5. Risk rule
Risk insight must be evidence-backed and phrased as “值得关注”，not diagnosis.

## 6. MVP
- Local mock persistence
- Record creation
- AI analysis mock
- Timeline
- Pattern detail
- Reality Check
- Report
- Privacy management UI
