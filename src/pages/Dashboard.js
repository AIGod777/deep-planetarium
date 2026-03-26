// ClearView — Dashboard Page

import { getState, getAnalyses } from '../store.js';
import { PLATFORMS } from '../platforms/index.js';
import { destroyChart, createBarChart } from '../utils/charts.js';
import { navigate } from '../router.js';
import { truncate } from '../utils/text.js';

let platformChart = null;

export function renderDashboard() {
  const container = document.getElementById('page-content');
  const state = getState();
  const fh = state.feedHealth;
  const analyses = getAnalyses();
  
  const score = fh.score ?? null;
  const hasData = analyses.length > 0;
  
  container.innerHTML = `
    <div class="dashboard stagger">
      <!-- Quick Analyze CTA -->
      <div class="card card-glow quick-analyze-card" id="quick-analyze-cta">
        <div class="flex items-center justify-between" style="flex-wrap: wrap; gap: var(--space-4);">
          <div>
            <h2 style="font-size: var(--text-2xl); font-weight: 800; margin-bottom: var(--space-1);">
              <span class="text-gradient">Protect Your Feed</span>
            </h2>
            <p class="text-muted text-sm">Paste any social media content to analyze it for propaganda, bias, and manipulation.</p>
          </div>
          <button class="btn btn-primary btn-lg" id="goto-analyzer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
            Analyze Content
          </button>
        </div>
      </div>
      
      <!-- Feed Health Score + Threat Cards -->
      <div class="dashboard-grid">
        <!-- Health Score -->
        <div class="card" style="grid-column: span 1; grid-row: span 2;">
          <div class="card-header">
            <span class="card-title">Feed Health</span>
            ${hasData ? `<span class="badge badge-${score >= 70 ? 'safe' : score >= 40 ? 'warning' : 'danger'}">${score >= 70 ? 'Healthy' : score >= 40 ? 'Caution' : 'At Risk'}</span>` : ''}
          </div>
          <div class="score-display">
            ${hasData ? `
              <div class="health-score-ring" id="health-ring">
                <svg viewBox="0 0 120 120" class="health-ring-svg">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(26,32,53,0.8)" stroke-width="8"/>
                  <circle cx="60" cy="60" r="52" fill="none" 
                    stroke="${score >= 70 ? '#00ff41' : score >= 40 ? '#ccff00' : '#ff0040'}" 
                    stroke-width="8" stroke-linecap="round"
                    stroke-dasharray="${2 * Math.PI * 52}" 
                    stroke-dashoffset="${2 * Math.PI * 52 * (1 - score / 100)}"
                    transform="rotate(-90 60 60)"
                    style="transition: stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)"/>
                </svg>
                <div class="health-score-center">
                  <span class="health-score-value" style="color: ${score >= 70 ? '#00ff41' : score >= 40 ? '#ccff00' : '#ff0040'}">${score}</span>
                  <span class="health-score-label">/ 100</span>
                </div>
              </div>
              <p class="text-sm text-muted mt-4 text-center">Based on ${fh.totalAnalyzed || analyses.length} analyzed posts</p>
            ` : `
              <div class="empty-state" style="padding: var(--space-8) 0;">
                <div style="font-size: 48px; opacity: 0.3; margin-bottom: var(--space-2);">🛡️</div>
                <p class="text-sm text-muted">Analyze your first post to see your Feed Health Score</p>
              </div>
            `}
          </div>
        </div>
        
        <!-- Threat Cards -->
        <div class="card card-${fh.propagandaCount > 0 ? 'danger' : 'safe'} threat-card">
          <div class="card-header">
            <span class="card-title">Propaganda</span>
            <span class="threat-icon">🔍</span>
          </div>
          <div class="card-value ${fh.propagandaCount > 0 ? 'text-danger' : 'text-safe'}">${fh.propagandaCount}</div>
          <p class="text-xs text-muted mt-2">Detections</p>
        </div>
        
        <div class="card card-${fh.biasAlerts > 0 ? 'warning' : 'safe'} threat-card">
          <div class="card-header">
            <span class="card-title">Bias Alerts</span>
            <span class="threat-icon">⚖️</span>
          </div>
          <div class="card-value ${fh.biasAlerts > 0 ? 'text-warning' : 'text-safe'}">${fh.biasAlerts}</div>
          <p class="text-xs text-muted mt-2">High bias content</p>
        </div>
        
        <div class="card card-${fh.suspiciousSources > 0 ? 'danger' : 'safe'} threat-card">
          <div class="card-header">
            <span class="card-title">Suspicious Sources</span>
            <span class="threat-icon">🛡️</span>
          </div>
          <div class="card-value ${fh.suspiciousSources > 0 ? 'text-danger' : 'text-safe'}">${fh.suspiciousSources}</div>
          <p class="text-xs text-muted mt-2">Low credibility</p>
        </div>
      </div>
      
      <!-- Platform Breakdown + Recent Timeline -->
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <span class="card-title">Platform Breakdown</span>
          </div>
          <div style="height: 220px;">
            <canvas id="platform-chart"></canvas>
          </div>
        </div>
        
        <div class="card">
          <div class="card-header">
            <span class="card-title">Recent Analyses</span>
            ${analyses.length > 0 ? `<span class="badge badge-info">${analyses.length} total</span>` : ''}
          </div>
          <div class="timeline" id="recent-timeline">
            ${analyses.length > 0 ? analyses.slice(0, 6).map(a => `
              <div class="timeline-item">
                <div class="timeline-dot" style="background: ${getStatusColor(a)}"></div>
                <div class="timeline-content">
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-bold">${truncate(a.text || a.content || 'Analysis', 40)}</span>
                    <span class="badge badge-${a.propaganda?.detected ? 'danger' : a.bias?.overallBias > 50 ? 'warning' : 'safe'}">
                      ${a.propaganda?.detected ? 'Propaganda' : a.bias?.overallBias > 50 ? 'Biased' : 'Clean'}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 mt-2">
                    <span class="platform-icon-sm" style="background: ${PLATFORMS[a.platform]?.color || '#005500'}">${PLATFORMS[a.platform]?.abbr || '??'}</span>
                    <span class="text-xs text-muted">${timeAgo(a.timestamp)}</span>
                  </div>
                </div>
              </div>
            `).join('') : `
              <div class="empty-state" style="padding: var(--space-6) 0;">
                <p class="text-sm text-muted">No analyses yet. Start by analyzing some content!</p>
              </div>
            `}
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Bind events
  document.getElementById('goto-analyzer')?.addEventListener('click', () => navigate('analyzer'));
  
  // Platform chart
  initPlatformChart(analyses);
}

function initPlatformChart(analyses) {
  const canvas = document.getElementById('platform-chart');
  if (!canvas) return;
  
  if (platformChart) destroyChart(platformChart);
  
  const platformCounts = {};
  analyses.forEach(a => {
    const p = a.platform || 'general';
    platformCounts[p] = (platformCounts[p] || 0) + 1;
  });
  
  const labels = Object.keys(PLATFORMS).filter(p => platformCounts[p]);
  const data = labels.map(p => platformCounts[p]);
  const colors = labels.map(p => PLATFORMS[p].color);
  
  if (labels.length === 0) {
    labels.push('No data');
    data.push(0);
    colors.push('#475569');
  }
  
  platformChart = createBarChart(canvas, labels.map(l => PLATFORMS[l]?.name || l), data, { colors });
}

function getStatusColor(analysis) {
  if (analysis.propaganda?.detected) return '#ff0040';
  if (analysis.bias?.overallBias > 50) return '#ccff00';
  return '#00ff41';
}

function timeAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function cleanupDashboard() {
  if (platformChart) {
    destroyChart(platformChart);
    platformChart = null;
  }
}
