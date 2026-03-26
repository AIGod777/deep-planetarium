// ClearView — Source Inspector Page

import { checkSourceCredibility, searchSource, getSourceDatabase } from '../engines/SourceCredibility.js';
import { escapeHtml } from '../utils/text.js';

export function renderSourceInspector() {
  const container = document.getElementById('page-content');
  
  container.innerHTML = `
    <div class="source-inspector stagger">
      <!-- Search Section -->
      <div class="card card-glow">
        <div class="card-header">
          <span class="card-title">Source Lookup</span>
        </div>
        <div class="flex gap-3" style="flex-wrap: wrap;">
          <input id="source-input" type="text" class="input" style="flex: 1; min-width: 280px;" 
            placeholder="Enter a domain (e.g. reuters.com), outlet name, or URL..." />
          <button id="check-source-btn" class="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            Check Credibility
          </button>
        </div>
      </div>
      
      <!-- Result Section -->
      <div id="source-result" class="hidden mt-4"></div>
      
      <!-- Source Database Browser -->
      <div class="card mt-4">
        <div class="card-header">
          <span class="card-title">Source Database</span>
          <span class="badge badge-neutral" id="source-count"></span>
        </div>
        <p class="text-sm text-muted mb-4">Our built-in database of major news sources with credibility scores. Click any source to view details.</p>
        
        <!-- Filter tabs -->
        <div class="tabs" id="source-tabs">
          <button class="tab active" data-filter="all">All</button>
          <button class="tab" data-filter="very_high">Very High</button>
          <button class="tab" data-filter="high">High</button>
          <button class="tab" data-filter="mixed">Mixed</button>
          <button class="tab" data-filter="low">Low</button>
          <button class="tab" data-filter="very_low">Very Low</button>
        </div>
        
        <div id="source-list" class="source-grid"></div>
      </div>
    </div>
  `;
  
  // Bind events
  const input = document.getElementById('source-input');
  const checkBtn = document.getElementById('check-source-btn');
  
  checkBtn.addEventListener('click', () => checkSource());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkSource();
  });
  
  // Tab filtering
  document.querySelectorAll('#source-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#source-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderSourceList(tab.dataset.filter);
    });
  });
  
  // Initial render
  renderSourceList('all');
}

function checkSource() {
  const input = document.getElementById('source-input');
  const query = input.value.trim();
  if (!query) return;
  
  const result = checkSourceCredibility(query);
  const resultSection = document.getElementById('source-result');
  resultSection.classList.remove('hidden');
  
  resultSection.innerHTML = `
    <div class="card" style="border-color: ${result.color}40;">
      <div class="flex gap-6" style="flex-wrap: wrap;">
        <!-- Score -->
        <div style="text-align: center; min-width: 160px;">
          <div class="score-ring-container">
            <svg viewBox="0 0 120 120" width="140" height="140">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(26,32,53,0.8)" stroke-width="8"/>
              <circle cx="60" cy="60" r="52" fill="none" 
                stroke="${result.color}" 
                stroke-width="8" stroke-linecap="round"
                stroke-dasharray="${2 * Math.PI * 52}" 
                stroke-dashoffset="${2 * Math.PI * 52 * (1 - (result.score || 0) / 100)}"
                transform="rotate(-90 60 60)"
                style="transition: stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)"/>
            </svg>
            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;">
              <div style="font-size: var(--text-4xl); font-weight: 800; font-family: var(--font-mono); color: ${result.color};">
                ${result.score ?? '?'}
              </div>
              <div class="text-xs text-muted">/ 100</div>
            </div>
          </div>
          <p style="color: ${result.color}; font-weight: 600; font-size: var(--text-sm); margin-top: var(--space-2);">${result.label}</p>
        </div>
        
        <!-- Details -->
        <div style="flex: 1; min-width: 280px;">
          <h3 style="font-size: var(--text-2xl); font-weight: 700; margin-bottom: var(--space-3);">
            ${escapeHtml(result.name || query)}
          </h3>
          
          <div class="flex flex-wrap gap-2 mb-4">
            ${result.type ? `<span class="badge badge-neutral">${escapeHtml(result.type.replace(/_/g, ' '))}</span>` : ''}
            ${result.bias ? `<span class="badge ${getBiasBadgeClass(result.bias)}">${escapeHtml(result.bias)}</span>` : ''}
            ${result.factual ? `<span class="badge badge-${result.factual === 'very_high' || result.factual === 'high' ? 'safe' : result.factual === 'mixed' || result.factual === 'mostly_factual' ? 'warning' : 'danger'}">${escapeHtml(result.factual.replace(/_/g, ' '))} factual</span>` : ''}
          </div>
          
          <p class="analysis-detail">${escapeHtml(result.explanation)}</p>
          
          ${result.note ? `
            <div class="analysis-block mt-4" style="border-color: rgba(239,68,68,0.3); background: rgba(239,68,68,0.05);">
              <p class="text-sm text-danger">⚠️ ${escapeHtml(result.note)}</p>
            </div>
          ` : ''}
          
          ${!result.found ? `
            <div class="analysis-block mt-4" style="border-color: rgba(245,158,11,0.3); background: rgba(245,158,11,0.05);">
              <p class="text-sm text-warning">⚠️ This source is not in our database. The score is an estimate based on domain patterns. For accurate results, try entering a well-known news outlet.</p>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderSourceList(filter) {
  const db = getSourceDatabase();
  const entries = Object.entries(db);
  
  const filtered = filter === 'all' ? entries : entries.filter(([, source]) => {
    if (filter === 'very_high') return source.score >= 85;
    if (filter === 'high') return source.score >= 70 && source.score < 85;
    if (filter === 'mixed') return source.score >= 50 && source.score < 70;
    if (filter === 'low') return source.score >= 25 && source.score < 50;
    if (filter === 'very_low') return source.score < 25;
    return true;
  });
  
  const sorted = filtered.sort((a, b) => b[1].score - a[1].score);
  
  document.getElementById('source-count').textContent = `${sorted.length} sources`;
  
  const list = document.getElementById('source-list');
  list.innerHTML = sorted.map(([domain, source]) => {
    const color = source.score >= 85 ? '#00ff41' : source.score >= 70 ? '#39ff14' : source.score >= 50 ? '#ccff00' : source.score >= 25 ? '#ccff00' : '#ff0040';
    
    return `
      <div class="source-card" data-domain="${escapeHtml(domain)}">
        <div class="flex items-center justify-between">
          <div>
            <span class="font-bold text-sm">${escapeHtml(source.name)}</span>
            <span class="text-xs text-muted" style="margin-left: var(--space-2);">${escapeHtml(domain)}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="badge ${getBiasBadgeClass(source.bias)}" style="font-size: 10px;">${escapeHtml(source.bias)}</span>
            <span class="text-sm font-mono font-bold" style="color: ${color};">${source.score}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  // Click to search
  list.querySelectorAll('.source-card').forEach(card => {
    card.addEventListener('click', () => {
      const domain = card.dataset.domain;
      document.getElementById('source-input').value = domain;
      checkSource();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function getBiasBadgeClass(bias) {
  if (!bias) return 'badge-neutral';
  const b = bias.toLowerCase();
  if (b.includes('center') && !b.includes('left') && !b.includes('right')) return 'badge-safe';
  if (b.includes('far')) return 'badge-danger';
  if (b.includes('left') || b.includes('right')) return 'badge-warning';
  return 'badge-neutral';
}
