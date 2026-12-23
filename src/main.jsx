import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { runEvaluations } from './services/eval.js';
import './styles.css';
import './calm-space-page-background.css';

// 评估测试入口：浏览器控制台执行 MirrorEval.run() 查看验收用例结果
window.MirrorEval = { run: runEvaluations };

createRoot(document.getElementById('root')).render(<App />);
