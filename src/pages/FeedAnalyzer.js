// ClearView — Feed Analyzer Page

import { addAnalysis, getState } from '../store.js';
import { detectPropaganda, calculateHealthScore } from '../engines/PropagandaDetector.js';
import { scoreBias } from '../engines/BiasScorer.js';
import { checkSourceCredibility } from '../engines/SourceCredibility.js';
import { parseContent, PLATFORMS } from '../platforms/index.js';
import { highlightText, wordCount, readabilityScore, sentimentScore, escapeHtml } from '../utils/text.js';
import { aiAnalyze, isAIAvailable } from '../engines/AIAnalyzer.js';

let currentResult = null;

export function renderAnalyzer() {
  const container = document.getElementById('page-content');
  
  container.innerHTML = `
    <div class="analyzer stagger">
      <!-- Input Section -->
      <div class="card card-glow">
        <div class="card-header">
          <span class="card-title">Content Input</span>
          <div class="flex items-center gap-3">
            <select id="platform-select" class="input" style="width: auto; min-width: 140px;">
              <option value="auto">🔍 Auto-Detect</option>
              ${Object.entries(PLATFORMS).map(([k, v]) => 
                `<option value="${k}">${v.icon} ${v.name}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        
        <textarea id="content-input" class="textarea textarea-lg" 
          placeholder="Paste any social media post, article excerpt, or content here...&#10;&#10;• Tweet threads&#10;• Facebook posts&#10;• Instagram captions&#10;• Reddit posts&#10;• YouTube descriptions&#10;• Any text content&#10;&#10;ClearView will analyze it for propaganda, bias, source credibility, and manipulation techniques — all locally on your device."></textarea>
        
        <div class="flex items-center justify-between mt-4" style="flex-wrap: wrap; gap: var(--space-3);">
          <div class="flex items-center gap-3">
            <button id="analyze-btn" class="btn btn-primary btn-lg">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
              </svg>
              Analyze
            </button>
            <button id="ai-analyze-btn" class="btn btn-secondary" style="display: none;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1.27A7 7 0 0 1 14 23h-4a7 7 0 0 1-6.73-5H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              </svg>
              AI Deep Analysis
            </button>
            <button id="clear-btn" class="btn btn-ghost">Clear</button>
          </div>
          <span id="word-counter" class="text-xs text-muted"></span>
        </div>
      </div>
      
      <!-- Results Section (hidden until analysis) -->
      <div id="results-section" class="hidden">
        <!-- Overview -->
        <div class="grid-3 mt-4">
          <div class="card" id="result-health">
            <div class="card-header">
              <span class="card-title">Health Score</span>
            </div>
            <div id="health-display"></div>
          </div>
          <div class="card" id="result-propaganda-score">
            <div class="card-header">
              <span class="card-title">Propaganda Score</span>
            </div>
            <div id="propaganda-display"></div>
          </div>
          <div class="card" id="result-bias-score">
            <div class="card-header">
              <span class="card-title">Bias Level</span>
            </div>
            <div id="bias-display"></div>
          </div>
        </div>
        
        <!-- Highlighted Text -->
        <div class="card mt-4" id="highlighted-section">
          <div class="card-header">
            <span class="card-title">Annotated Content</span>
            <div class="flex gap-2" id="highlight-legend"></div>
          </div>
          <div id="highlighted-text" class="analysis-detail" style="line-height: 2; font-size: var(--text-base);"></div>
        </div>
        
        <!-- Technique Breakdown -->
        <div class="card mt-4" id="techniques-section">
          <div class="card-header">
            <span class="card-title">Detected Techniques</span>
            <span id="technique-count" class="badge badge-neutral"></span>
          </div>
          <div id="techniques-list"></div>
        </div>
        
        <!-- Engagement Bait -->
        <div class="card mt-4 hidden" id="engagement-section">
          <div class="card-header">
            <span class="card-title">Engagement Bait</span>
          </div>
          <div id="engagement-list"></div>
        </div>
        
        <!-- Text Stats -->
        <div class="card mt-4">
          <div class="card-header">
            <span class="card-title">Content Stats</span>
          </div>
          <div class="grid-4" id="content-stats"></div>
        </div>
        
        <!-- AI Results -->
        <div class="card mt-4 hidden" id="ai-results">
          <div class="card-header">
            <span class="card-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2" style="margin-right:4px;">
                <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1.27A7 7 0 0 1 14 23h-4a7 7 0 0 1-6.73-5H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              </svg>
              AI-Enhanced Analysis
            </span>
            <span class="badge badge-info">AI</span>
          </div>
          <div id="ai-results-content"></div>
        </div>
      </div>
    </div>
  `;
  
  // Bind events
  const input = document.getElementById('content-input');
  const analyzeBtn = document.getElementById('analyze-btn');
  const aiBtn = document.getElementById('ai-analyze-btn');
  const clearBtn = document.getElementById('clear-btn');
  const counter = document.getElementById('word-counter');
  
  input.addEventListener('input', () => {
    const wc = wordCount(input.value);
    counter.textContent = wc > 0 ? `${wc} words` : '';
  });
  
  analyzeBtn.addEventListener('click', () => runAnalysis());
  clearBtn.addEventListener('click', () => {
    input.value = '';
    counter.textContent = '';
    document.getElementById('results-section').classList.add('hidden');
    currentResult = null;
  });
  
  // Check AI availability
  isAIAvailable().then(available => {
    if (available) {
      aiBtn.style.display = '';
      aiBtn.addEventListener('click', () => runAIAnalysis());
    }
  });
}

async function runAnalysis() {
  const input = document.getElementById('content-input');
  const text = input.value.trim();
  
  if (!text) return;
  
  const platformSelect = document.getElementById('platform-select');
  const selectedPlatform = platformSelect.value === 'auto' ? null : platformSelect.value;
  
  // Parse content
  const parsed = parseContent(text, selectedPlatform);
  const contentToAnalyze = parsed.cleanContent || text;
  
  // Run engines
  const settings = getState().settings;
  const propaganda = detectPropaganda(contentToAnalyze, { sensitivity: settings.sensitivityLevel });
  const bias = scoreBias(contentToAnalyze);
  const sentiment = sentimentScore(contentToAnalyze);
  const readability = readabilityScore(contentToAnalyze);
  const health = calculateHealthScore(propaganda);
  
  // Extract URLs for source checking
  const urls = parsed.metadata?.urls || [];
  let source = null;
  if (urls.length > 0) {
    source = checkSourceCredibility(urls[0]);
  }
  
  currentResult = {
    text: text.slice(0, 200),
    content: contentToAnalyze,
    platform: parsed.platform,
    propaganda,
    bias,
    sentiment,
    readability,
    source,
    healthScore: health,
    metadata: parsed.metadata,
  };
  
  // Save to store
  addAnalysis(currentResult);
  
  // Update platform select if auto-detected
  if (!selectedPlatform && parsed.platform !== 'general') {
    platformSelect.value = parsed.platform;
  }
  
  // Render results
  renderResults(currentResult);
}

function renderResults(result) {
  const section = document.getElementById('results-section');
  section.classList.remove('hidden');
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  
  // Health Score
  const healthDisplay = document.getElementById('health-display');
  const hScore = result.healthScore;
  const hColor = hScore >= 70 ? '#00ff41' : hScore >= 40 ? '#ccff00' : '#ff0040';
  healthDisplay.innerHTML = `
    <div class="card-value" style="color: ${hColor}; font-size: var(--text-5xl);">${hScore}</div>
    <span class="text-xs text-muted">${hScore >= 70 ? 'Healthy Content' : hScore >= 40 ? 'Use Caution' : 'High Risk Content'}</span>
  `;
  
  // Propaganda Score
  const propDisplay = document.getElementById('propaganda-display');
  const pScore = result.propaganda.overallScore;
  const pColor = pScore <= 20 ? '#00ff41' : pScore <= 50 ? '#ccff00' : '#ff0040';
  propDisplay.innerHTML = `
    <div class="card-value" style="color: ${pColor}; font-size: var(--text-5xl);">${pScore}</div>
    <span class="text-xs text-muted">${result.propaganda.techniques.length} technique${result.propaganda.techniques.length !== 1 ? 's' : ''} detected</span>
  `;
  
  // Bias Score
  const biasDisplay = document.getElementById('bias-display');
  const bBias = result.bias.overallBias;
  const bColor = bBias <= 20 ? '#00ff41' : bBias <= 50 ? '#ccff00' : '#ff0040';
  biasDisplay.innerHTML = `
    <div class="card-value" style="color: ${bColor}; font-size: var(--text-5xl);">${bBias}</div>
    <span class="badge badge-neutral mt-2">${result.bias.label}</span>
  `;
  
  // Highlighted text
  const highlightedEl = document.getElementById('highlighted-text');
  highlightedEl.innerHTML = highlightText(result.content, result.propaganda.spans);
  
  // Legend
  const legendEl = document.getElementById('highlight-legend');
  const usedTypes = new Set(result.propaganda.spans.map(s => s.label));
  legendEl.innerHTML = Array.from(usedTypes).map(type => 
    `<span class="tag">${type}</span>`
  ).join('');
  
  // Technique breakdown
  const techCount = document.getElementById('technique-count');
  techCount.textContent = `${result.propaganda.techniques.length} found`;
  techCount.className = `badge badge-${result.propaganda.techniques.length > 0 ? 'danger' : 'safe'}`;
  
  const techList = document.getElementById('techniques-list');
  if (result.propaganda.techniques.length === 0) {
    techList.innerHTML = `
      <div class="analysis-block" style="border-color: rgba(16,185,129,0.2);">
        <div class="analysis-block-title text-safe">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          No propaganda techniques detected
        </div>
        <p class="analysis-detail mt-2">This content appears to be free of common propaganda and manipulation techniques.</p>
      </div>
    `;
  } else {
    techList.innerHTML = result.propaganda.techniques.map(tech => `
      <div class="analysis-block" style="border-left: 3px solid ${tech.color};">
        <div class="analysis-block-header">
          <div class="analysis-block-title" style="color: ${tech.color};">
            <span style="width:8px;height:8px;border-radius:50%;background:${tech.color};display:inline-block;"></span>
            ${escapeHtml(tech.name)}
          </div>
          <div class="flex items-center gap-2">
            <span class="badge badge-${tech.severity === 'high' ? 'danger' : tech.severity === 'medium' ? 'warning' : 'neutral'}">${tech.severity}</span>
            <span class="text-xs font-mono text-muted">${Math.round(tech.confidence * 100)}%</span>
          </div>
        </div>
        <p class="analysis-detail">${escapeHtml(tech.description)}</p>
        ${tech.matches.length > 0 ? `
          <div class="flex flex-wrap gap-1 mt-2">
            ${tech.matches.slice(0, 5).map(m => `<span class="tag">"${escapeHtml(m)}"</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `).join('');
  }
  
  // Engagement bait
  const engSection = document.getElementById('engagement-section');
  if (result.propaganda.engagementBait.length > 0) {
    engSection.classList.remove('hidden');
    document.getElementById('engagement-list').innerHTML = result.propaganda.engagementBait.map(eb => `
      <div class="analysis-block">
        <div class="analysis-block-title text-warning">⚡ ${escapeHtml(eb.type.replace(/_/g, ' '))}</div>
        <div class="flex flex-wrap gap-1 mt-2">
          ${eb.matches.map(m => `<span class="tag">"${escapeHtml(m)}"</span>`).join('')}
        </div>
      </div>
    `).join('');
  } else {
    engSection.classList.add('hidden');
  }
  
  // Content stats
  const stats = document.getElementById('content-stats');
  stats.innerHTML = `
    <div class="stat-block">
      <div class="text-xs text-muted mb-2">Sentiment</div>
      <div class="font-bold" style="color: ${result.sentiment.label === 'positive' ? '#00ff41' : result.sentiment.label === 'negative' ? '#ff0040' : '#005500'}">
        ${result.sentiment.label.charAt(0).toUpperCase() + result.sentiment.label.slice(1)}
      </div>
      <div class="text-xs font-mono text-muted">${result.sentiment.score.toFixed(2)}</div>
    </div>
    <div class="stat-block">
      <div class="text-xs text-muted mb-2">Readability</div>
      <div class="font-bold">${result.readability.grade}</div>
      <div class="text-xs font-mono text-muted">Score: ${result.readability.score}</div>
    </div>
    <div class="stat-block">
      <div class="text-xs text-muted mb-2">Emotional Load</div>
      <div class="font-bold" style="color: ${result.propaganda.emotionalManipulation > 60 ? '#ff0040' : result.propaganda.emotionalManipulation > 30 ? '#ccff00' : '#00ff41'}">
        ${result.propaganda.emotionalManipulation}%
      </div>
    </div>
    <div class="stat-block">
      <div class="text-xs text-muted mb-2">Platform</div>
      <div class="font-bold" style="color: ${PLATFORMS[result.platform]?.color || '#005500'}">
        ${PLATFORMS[result.platform]?.name || 'General'}
      </div>
    </div>
  `;
}

async function runAIAnalysis() {
  if (!currentResult) {
    const input = document.getElementById('content-input');
    if (input.value.trim()) {
      await runAnalysis();
    } else return;
  }
  
  const aiSection = document.getElementById('ai-results');
  const aiContent = document.getElementById('ai-results-content');
  aiSection.classList.remove('hidden');
  
  aiContent.innerHTML = `
    <div class="flex items-center gap-3" style="padding: var(--space-4) 0;">
      <div class="privacy-dot" style="width:8px;height:8px;background:var(--accent-cyan);"></div>
      <span class="text-sm text-muted">Analyzing with Gemini AI... Content is being sent to Google's API.</span>
    </div>
  `;
  
  const result = await aiAnalyze(currentResult.content, { platform: currentResult.platform });
  
  if (result.success) {
    const data = result.data;
    aiContent.innerHTML = `
      <div class="analysis-block" style="border-color: rgba(0,212,255,0.2);">
        ${data.overallAssessment ? `
          <div class="analysis-block-title text-info">Overall Assessment</div>
          <p class="analysis-detail mt-2">${escapeHtml(data.overallAssessment)}</p>
        ` : ''}
        
        ${data.manipulation?.logicalFallacies?.length > 0 ? `
          <div class="mt-4">
            <div class="analysis-block-title text-warning">Logical Fallacies</div>
            <ul class="analysis-detail mt-2" style="list-style: disc; padding-left: 20px;">
              ${data.manipulation.logicalFallacies.map(f => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${data.manipulation?.missingContext?.length > 0 ? `
          <div class="mt-4">
            <div class="analysis-block-title text-danger">Missing Context</div>
            <ul class="analysis-detail mt-2" style="list-style: disc; padding-left: 20px;">
              ${data.manipulation.missingContext.map(c => `<li>${escapeHtml(c)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${data.credibility?.factCheckSuggestions?.length > 0 ? `
          <div class="mt-4">
            <div class="analysis-block-title text-info">Fact-Check Suggestions</div>
            <ul class="analysis-detail mt-2" style="list-style: disc; padding-left: 20px;">
              ${data.credibility.factCheckSuggestions.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </div>
    `;
  } else {
    aiContent.innerHTML = `
      <div class="analysis-block" style="border-color: rgba(239,68,68,0.2);">
        <div class="analysis-block-title text-danger">AI Analysis Error</div>
        <p class="analysis-detail mt-2">${escapeHtml(result.error)}</p>
      </div>
    `;
  }
}
