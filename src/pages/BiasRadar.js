// ClearView — Bias Radar Page

import { scoreBias, getSourceBiasDatabase } from '../engines/BiasScorer.js';
import { createRadarChart, destroyChart } from '../utils/charts.js';
import { escapeHtml } from '../utils/text.js';

let radarChart = null;

export function renderBiasRadar() {
  const container = document.getElementById('page-content');
  
  container.innerHTML = `
    <div class="bias-radar stagger">
      <!-- Input -->
      <div class="card card-glow">
        <div class="card-header">
          <span class="card-title">Bias Analysis</span>
        </div>
        <textarea id="bias-input" class="textarea textarea-lg" 
          placeholder="Paste content here to analyze its political and ideological bias on multiple axes..."></textarea>
        <div class="flex items-center gap-3 mt-4">
          <button id="bias-analyze-btn" class="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/>
              <circle cx="12" cy="12" r="2"/>
            </svg>
            Score Bias
          </button>
          <button id="bias-clear-btn" class="btn btn-ghost">Clear</button>
        </div>
      </div>
      
      <!-- Results (hidden until analysis) -->
      <div id="bias-results" class="hidden mt-4">
        <div class="grid-2">
          <!-- Radar Chart -->
          <div class="card" style="min-height: 360px;">
            <div class="card-header">
              <span class="card-title">Bias Spectrum</span>
            </div>
            <div style="max-width: 350px; margin: 0 auto;">
              <canvas id="bias-radar-chart"></canvas>
            </div>
          </div>
          
          <!-- Scores -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Score Breakdown</span>
              <span id="bias-label" class="badge badge-neutral"></span>
            </div>
            
            <div class="flex flex-col gap-4" id="bias-scores">
            </div>
          </div>
        </div>
        
        <!-- Indicators -->
        <div class="card mt-4" id="bias-indicators-section">
          <div class="card-header">
            <span class="card-title">Detected Indicators</span>
          </div>
          <div id="bias-indicators"></div>
        </div>
        
        <!-- Explanation -->
        <div class="card mt-4">
          <div class="card-header">
            <span class="card-title">Analysis Explanation</span>
          </div>
          <p id="bias-explanation" class="analysis-detail"></p>
        </div>
      </div>
      
      <!-- Media Bias Reference -->
      <div class="card mt-4">
        <div class="card-header">
          <span class="card-title">Media Bias Reference Chart</span>
        </div>
        <p class="text-sm text-muted mb-4">Known political leanings of major media outlets based on aggregated public data.</p>
        <div class="bias-spectrum">
          <div class="bias-spectrum-header">
            <span class="text-xs font-bold" style="color: #00cc33;">← Left</span>
            <span class="text-xs font-bold" style="color: #005500;">Center</span>
            <span class="text-xs font-bold" style="color: #ff0040;">Right →</span>
          </div>
          <div class="bias-spectrum-bar">
            <div class="bias-spectrum-gradient"></div>
            ${renderSpectrumSources()}
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Bind events
  document.getElementById('bias-analyze-btn').addEventListener('click', () => analyzeBias());
  document.getElementById('bias-clear-btn').addEventListener('click', () => {
    document.getElementById('bias-input').value = '';
    document.getElementById('bias-results').classList.add('hidden');
    if (radarChart) { destroyChart(radarChart); radarChart = null; }
  });
}

function analyzeBias() {
  const input = document.getElementById('bias-input');
  const text = input.value.trim();
  if (!text) return;
  
  const result = scoreBias(text);
  
  const section = document.getElementById('bias-results');
  section.classList.remove('hidden');
  
  // Radar chart
  if (radarChart) destroyChart(radarChart);
  const canvas = document.getElementById('bias-radar-chart');
  const axes = result.axes;
  radarChart = createRadarChart(
    canvas,
    Object.keys(axes),
    Object.values(axes),
  );
  
  // Label
  const labelEl = document.getElementById('bias-label');
  labelEl.textContent = result.label;
  labelEl.className = `badge badge-${result.overallBias <= 20 ? 'safe' : result.overallBias <= 50 ? 'warning' : 'danger'}`;
  
  // Score bars
  document.getElementById('bias-scores').innerHTML = `
    ${renderScoreBar('Left ↔ Right', result.leftRight, -3, 3, '#00cc33', '#ff0040')}
    ${renderScoreBar('Libertarian ↔ Authoritarian', result.authLib, -3, 3, '#00ff41', '#ccff00')}
    ${renderScoreBar('Sensationalism', result.sensationalism, 0, 100, '#005500', '#ff0040')}
    ${renderScoreBar('Overall Bias', result.overallBias, 0, 100, '#00ff41', '#ff0040')}
    
    <div class="analysis-block mt-2">
      <div class="flex items-center justify-between">
        <span class="text-sm">Framing</span>
        <span class="badge badge-${result.framing === 'positive' ? 'safe' : result.framing === 'negative' ? 'danger' : 'neutral'}">${result.framing}</span>
      </div>
    </div>
  `;
  
  // Indicators
  const indicatorsEl = document.getElementById('bias-indicators');
  if (result.indicators.length === 0) {
    indicatorsEl.innerHTML = '<p class="text-sm text-muted">No strong bias indicators detected in this content.</p>';
  } else {
    indicatorsEl.innerHTML = result.indicators.map(ind => `
      <div class="analysis-block" style="border-left: 3px solid ${ind.type === 'left' ? '#00cc33' : '#ff0040'};">
        <div class="analysis-block-title" style="color: ${ind.type === 'left' ? '#00cc33' : '#ff0040'};">${escapeHtml(ind.label)}</div>
        <div class="flex flex-wrap gap-1 mt-2">
          ${ind.terms.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
    `).join('');
  }
  
  // Explanation
  document.getElementById('bias-explanation').textContent = result.explanation;
  
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderScoreBar(label, value, min, max, colorLow, colorHigh) {
  const range = max - min;
  const pct = ((value - min) / range) * 100;
  const color = value > (max + min) / 2 ? colorHigh : colorLow;
  
  return `
    <div>
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm">${label}</span>
        <span class="text-sm font-mono" style="color: ${color};">${typeof value === 'number' ? value.toFixed(1) : value}</span>
      </div>
      <div class="progress-bar" style="height: 8px; position: relative;">
        ${min < 0 ? `<div style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(255,255,255,0.1);z-index:1;"></div>` : ''}
        <div class="progress-fill" style="width: ${pct}%; background: ${color};"></div>
      </div>
    </div>
  `;
}

function renderSpectrumSources() {
  const db = getSourceBiasDatabase();
  const entries = Object.entries(db)
    .map(([key, val]) => ({ key, ...val }))
    .sort((a, b) => a.lr - b.lr);
  
  // Take a representative sample
  const sample = entries.filter((_, i) => i % 2 === 0).slice(0, 15);
  
  return `
    <div class="spectrum-sources">
      ${sample.map(s => {
        const pct = ((s.lr + 3) / 6) * 100;
        return `<div class="spectrum-source" style="left: ${pct}%;" title="${s.label}: ${s.key}">
          <div class="spectrum-dot" style="background: ${s.lr <= -2 ? '#00cc33' : s.lr <= -0.5 ? '#00cc33' : s.lr < 0.5 ? '#005500' : s.lr < 2 ? '#ff3366' : '#ff0040'};"></div>
          <span class="spectrum-label">${s.key.replace(/\.com$|\.org$|\.co\.uk$/,'').slice(0,10)}</span>
        </div>`;
      }).join('')}
    </div>
  `;
}

export function cleanupBiasRadar() {
  if (radarChart) {
    destroyChart(radarChart);
    radarChart = null;
  }
}
