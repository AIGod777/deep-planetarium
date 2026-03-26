// ClearView — Echo Chamber Page

import { getAnalyses } from '../store.js';
import { analyzeEchoChamber, generateCounterPerspective } from '../engines/EchoChamberDetector.js';
import { createPieChart, createBarChart, destroyChart } from '../utils/charts.js';
import { escapeHtml } from '../utils/text.js';

let topicChart = null;
let biasChart = null;

export function renderEchoChamber() {
  const container = document.getElementById('page-content');
  const analyses = getAnalyses();
  const echo = analyzeEchoChamber(analyses);
  const scoreColor = echo.diversityScore >= 70 ? '#00ff41' : echo.diversityScore >= 40 ? '#ccff00' : '#ff0040';
  const circumference = 2 * Math.PI * 52;

  container.innerHTML = `
    <div class="echo-chamber stagger">
      <div class="card card-glow">
        <div class="flex gap-6" style="flex-wrap:wrap;align-items:center;">
          <div style="text-align:center;min-width:180px;position:relative;">
            <svg viewBox="0 0 120 120" width="160" height="160">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(26,32,53,0.8)" stroke-width="8"/>
              <circle cx="60" cy="60" r="52" fill="none" stroke="${scoreColor}" stroke-width="8" stroke-linecap="round"
                stroke-dasharray="${circumference}" stroke-dashoffset="${circumference * (1 - echo.diversityScore / 100)}"
                transform="rotate(-90 60 60)" style="transition:stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)"/>
            </svg>
            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;">
              <div style="font-size:var(--text-4xl);font-weight:800;font-family:var(--font-mono);color:${scoreColor};">${echo.diversityScore}</div>
              <div class="text-xs text-muted">/ 100</div>
            </div>
            <p style="font-weight:700;font-size:var(--text-lg);margin-top:var(--space-2);color:${scoreColor};">${echo.bubbleSize}</p>
          </div>
          <div style="flex:1;min-width:280px;">
            <h2 style="font-size:var(--text-2xl);font-weight:800;margin-bottom:var(--space-2);">Viewpoint Diversity Score</h2>
            <p class="text-sm text-muted" style="line-height:1.7;">${escapeHtml(echo.summary)}</p>
            <div class="grid-3 mt-4">
              <div class="stat-block"><div class="text-xs text-muted">Sources</div><div class="font-bold text-lg">${echo.sourceDiversity}%</div></div>
              <div class="stat-block"><div class="text-xs text-muted">Topic Focus</div><div class="font-bold text-lg">${echo.topicConcentration}%</div></div>
              <div class="stat-block"><div class="text-xs text-muted">Blind Spots</div><div class="font-bold text-lg ${echo.missingPerspectives.length > 0 ? 'text-warning' : 'text-safe'}">${echo.missingPerspectives.length}</div></div>
            </div>
          </div>
        </div>
      </div>
      <div class="grid-2 mt-4">
        <div class="card"><div class="card-header"><span class="card-title">Topic Distribution</span></div>
          <div style="height:280px;display:flex;align-items:center;justify-content:center;">
            ${Object.values(echo.topicDistribution).some(v => v > 0) ? '<canvas id="echo-topic-chart"></canvas>' : '<p class="text-sm text-muted">Analyze more content to see topics</p>'}
          </div>
        </div>
        <div class="card"><div class="card-header"><span class="card-title">Bias Distribution</span></div>
          <div style="height:280px;display:flex;align-items:center;justify-content:center;">
            ${(echo.biasDistribution.left + echo.biasDistribution.center + echo.biasDistribution.right) > 0 ? '<canvas id="echo-bias-chart"></canvas>' : '<p class="text-sm text-muted">Analyze more content to see bias</p>'}
          </div>
        </div>
      </div>
      <div class="card mt-4"><div class="card-header"><span class="card-title">Perspective Blind Spots</span>
        <span class="badge badge-${echo.missingPerspectives.length > 0 ? 'warning' : 'safe'}">${echo.missingPerspectives.length} found</span></div>
        ${echo.missingPerspectives.length === 0 ? '<p class="text-sm text-safe">Great coverage! No major blind spots.</p>' :
          `<div class="flex flex-col gap-3">${echo.missingPerspectives.map(mp => `<div class="analysis-block" style="border-left:3px solid #ccff00;"><div class="analysis-block-title text-warning">${escapeHtml(mp.topic)}</div><p class="analysis-detail mt-2">${escapeHtml(mp.suggestion)}</p></div>`).join('')}</div>`}
      </div>
      ${echo.recommendations.length > 0 ? `<div class="card mt-4"><div class="card-header"><span class="card-title">Recommendations</span></div>
        <div class="flex flex-col gap-3">${echo.recommendations.map(rec => `<div class="analysis-block" style="border-left:3px solid var(--accent-cyan);"><div class="analysis-block-title text-info">${escapeHtml(rec.title)}</div><p class="analysis-detail mt-2">${escapeHtml(rec.description)}</p>${rec.sources ? `<div class="flex flex-wrap gap-2 mt-3">${rec.sources.map(s => `<span class="tag">${escapeHtml(s.name)} (${escapeHtml(s.bias)})</span>`).join('')}</div>` : ''}</div>`).join('')}</div></div>` : ''}
      <div class="card mt-4"><div class="card-header"><span class="card-title">Challenge Mode</span><span class="badge badge-info">Beta</span></div>
        <p class="text-sm text-muted mb-4">Enter a topic to see counter-perspectives.</p>
        <div class="flex gap-3" style="flex-wrap:wrap;"><input id="challenge-input" type="text" class="input" style="flex:1;" placeholder="Enter a topic or claim..." /><button id="challenge-btn" class="btn btn-secondary">Generate Counter-Perspectives</button></div>
        <div id="challenge-results" class="mt-4"></div>
      </div>
    </div>`;

  initCharts(echo);
  document.getElementById('challenge-btn')?.addEventListener('click', () => {
    const input = document.getElementById('challenge-input').value.trim();
    if (!input) return;
    const cp = generateCounterPerspective(input, 0);
    document.getElementById('challenge-results').innerHTML = cp.perspectives.map(p => {
      const c = p.viewpoint === 'Conservative' ? '#ff0040' : p.viewpoint === 'Progressive' ? '#00cc33' : '#005500';
      return `<div class="analysis-block" style="border-left:3px solid ${c};"><div class="analysis-block-title" style="color:${c};">${escapeHtml(p.viewpoint)} Perspective</div><p class="analysis-detail mt-2">${escapeHtml(p.summary)}</p><div class="flex flex-wrap gap-2 mt-2">${p.suggestedSources.map(s => `<span class="tag">${escapeHtml(s)}</span>`).join('')}</div></div>`;
    }).join('');
  });
}

function initCharts(echo) {
  const topicCanvas = document.getElementById('echo-topic-chart');
  if (topicCanvas) {
    const labels = Object.keys(echo.topicDistribution).filter(k => echo.topicDistribution[k] > 0);
    if (labels.length > 0) {
      if (topicChart) destroyChart(topicChart);
      topicChart = createPieChart(topicCanvas, labels.map(l => l.charAt(0).toUpperCase() + l.slice(1)), labels.map(k => echo.topicDistribution[k]));
    }
  }
  const biasCanvas = document.getElementById('echo-bias-chart');
  if (biasCanvas) {
    const { left, center, right } = echo.biasDistribution;
    if (left + center + right > 0) {
      if (biasChart) destroyChart(biasChart);
      biasChart = createBarChart(biasCanvas, ['Left', 'Center', 'Right'], [left, center, right], { colors: ['#00cc33', '#005500', '#ff0040'] });
    }
  }
}

export function cleanupEchoChamber() {
  if (topicChart) { destroyChart(topicChart); topicChart = null; }
  if (biasChart) { destroyChart(biasChart); biasChart = null; }
}
