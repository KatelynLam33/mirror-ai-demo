import React, { useState } from 'react';
import { StoreProvider, useStore } from './store.jsx';
import { AIService } from './services/ai.js';
import { computeContentWeight } from './services/weighting.js';
import { Phone } from './ui.jsx';
import { OnboardingPage, SetupPage, HomePage, RecordPage, ProcessingPage } from './pages/core.jsx';
import { InsightPage, TimelinePage, EventDetailPage, PatternDetailPage, RealityCheckPage, RiskInsightPage } from './pages/insight.jsx';
import { ReportPage, YearReviewPage, MePage } from './pages/report.jsx';

const NAV_ROUTES = ['home', 'record', 'timeline', 'report', 'me'];

function Shell() {
  const { state, dispatch } = useStore();
  // 每次刷新 / 重新进入网址都先展示引导页，从引导页进入 app
  const [route, setRoute] = useState({ name: 'onboarding', params: {} });
  const [session, setSession] = useState({ lastRecord: null });

  const go = (name, params = {}) => setRoute({ name, params });

  // Record -> Processing pipeline（Mock AI service，可整体替换为真实 LLM/RAG）
  const startProcessing = ({ rawText, thumb, weightResult, compress, sticker }) => {
    go('processing');
    (async () => {
      const analysis = await AIService.analyzeText(rawText);
      const recall = await AIService.recallHistory(analysis, state.events);
      const now = new Date();
      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      // 内容权重：决定存储策略，与关系风险完全解耦
      const w = weightResult || computeContentWeight({
        characterCount: rawText.length,
        tagCount: new Set(analysis.behaviorSignals.flatMap(s => s.tagIds)).size,
      });
      const storageMode = w.storageMode === 'USER_CHOICE' ? (compress ? 'COMPRESSED' : 'FULL') : w.storageMode;
      const event = {
        id: 'e' + Date.now(), date,
        rawText: compress ? null : rawText, // 用户选择简化时不保存原文（明确确认，非静默）
        title: analysis.title, topic: analysis.topic,
        canonicalType: analysis.canonicalType,
        emotion: analysis.emotion, // 系统根据内容自动打标，无需用户选择
        need: analysis.need, behavior: analysis.behavior, impact: analysis.impact,
        tags: analysis.behaviorSignals.flatMap(s => s.tagIds),
        attachmentThumb: thumb || null,
        sticker: sticker || null, // 用户自选表情贴纸（贴在对应日期）
        contentWeight: w.weight, storageMode, compressed: Boolean(compress),
        ...(compress ? { eventSummary: analysis.title, compressedAt: now.toISOString() } : {}),
        source: 'user', createdAt: now.toISOString(),
      };
      const realityCheck = await AIService.detectRealityCheck(analysis, state.events, state.patterns);
      const { patterns, pattern } = AIService.applyPatterns(analysis, event, state.patterns, state.events);
      if (realityCheck) {
        realityCheck.currentEvidenceId = event.id;
        realityCheck.contradictingEventIds = [event.id];
        event.rcId = realityCheck.id;
      }
      dispatch({ type: 'ADD_EVENT', payload: event });
      dispatch({ type: 'SET_PATTERNS', payload: patterns });
      if (realityCheck) dispatch({ type: 'ADD_REALITY_CHECK', payload: realityCheck });
      setSession({ lastRecord: { event, analysis, recall, pattern, realityCheck } });
    })();
  };

  const pipeline = { hint: '正在与你的历史记录对比...', finish: () => go('insight') };

  let content;
  switch (route.name) {
    case 'onboarding': content = <OnboardingPage go={go} />; break;
    case 'setup': content = <SetupPage go={go} />; break;
    case 'home': content = <HomePage go={go} />; break;
    case 'record': content = <RecordPage go={go} startProcessing={startProcessing} />; break;
    case 'processing': content = <ProcessingPage pipeline={pipeline} />; break;
    case 'insight': content = <InsightPage go={go} session={session} />; break;
    case 'timeline': content = <TimelinePage go={go} />; break;
    case 'event': content = <EventDetailPage go={go} params={route.params} />; break;
    case 'pattern': content = <PatternDetailPage go={go} params={route.params} />; break;
    case 'reality': content = <RealityCheckPage go={go} params={route.params} />; break;
    case 'risk': content = <RiskInsightPage go={go} params={route.params} />; break;
    case 'report': content = <ReportPage go={go} />; break;
    case 'year': content = <YearReviewPage go={go} />; break;
    case 'me': content = <MePage go={go} />; break;
    default: content = <HomePage go={go} />;
  }

  const showNav = NAV_ROUTES.includes(route.name);
  return (
    <div className="desktop">
      <main className="stage">
        <Phone route={route.name} go={go} showNav={showNav}>{content}</Phone>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
