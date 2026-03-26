// ClearView — Settings Page

import { getState, updateState, saveApiKey, getApiKey, removeApiKey, exportAllData, nuclearDelete, clearAnalyses } from '../store.js';
import { escapeHtml } from '../utils/text.js';
import { isAIAvailable } from '../engines/AIAnalyzer.js';

export function renderSettings() {
  const container = document.getElementById('page-content');
  const state = getState();
  const s = state.settings;

  container.innerHTML = `
    <div class="settings stagger">
      <!-- Privacy Dashboard -->
      <div class="card card-safe">
        <div class="card-header"><span class="card-title">🔒 Privacy Dashboard</span></div>
        <div class="analysis-block" style="border-color:rgba(16,185,129,0.2);background:rgba(16,185,129,0.05);">
          <p class="text-sm text-safe font-bold mb-2">Your data stays on YOUR device.</p>
          <ul class="analysis-detail" style="list-style:disc;padding-left:20px;line-height:2;">
            <li>All analysis runs <strong>locally in your browser</strong> — no servers, no tracking</li>
            <li>Data is stored in <strong>localStorage</strong> — never uploaded anywhere</li>
            <li>API keys are <strong>encrypted with AES-256-GCM</strong> before storage</li>
            <li>AI analysis (optional) sends content <strong>only when you click the button</strong></li>
            <li>You can export or permanently delete all data anytime</li>
          </ul>
        </div>
      </div>

      <!-- AI Integration -->
      <div class="card mt-4">
        <div class="card-header"><span class="card-title">🤖 AI Integration</span><span class="badge badge-info">Optional</span></div>
        <p class="text-sm text-muted mb-4">Add a Gemini API key to enable AI-powered deep analysis. Your key is encrypted locally and never shared.</p>
        <div class="input-group mb-4">
          <label class="input-label">Gemini API Key</label>
          <div class="flex gap-3"><input id="api-key-input" type="password" class="input" style="flex:1;" placeholder="Enter your Gemini API key..." /><button id="save-key-btn" class="btn btn-primary">Save Key</button><button id="remove-key-btn" class="btn btn-danger" style="display:none;">Remove</button></div>
          <p class="text-xs text-muted mt-2">Get a free API key from <a href="https://aistudio.google.com/apikey" target="_blank">Google AI Studio</a></p>
        </div>
        <div id="ai-status" class="analysis-block mt-2"></div>
      </div>

      <!-- Analysis Preferences -->
      <div class="card mt-4">
        <div class="card-header"><span class="card-title">⚙️ Analysis Preferences</span></div>
        <div class="input-group mb-4">
          <label class="input-label">Detection Sensitivity</label>
          <select id="sensitivity-select" class="input" style="max-width:300px;">
            <option value="conservative" ${s.sensitivityLevel === 'conservative' ? 'selected' : ''}>Conservative — Fewer false positives</option>
            <option value="balanced" ${s.sensitivityLevel === 'balanced' ? 'selected' : ''}>Balanced — Recommended</option>
            <option value="aggressive" ${s.sensitivityLevel === 'aggressive' ? 'selected' : ''}>Aggressive — Catch everything</option>
          </select>
          <p class="text-xs text-muted mt-1">Higher sensitivity may flag benign content as propaganda.</p>
        </div>
      </div>

      <!-- Data Management -->
      <div class="card mt-4">
        <div class="card-header"><span class="card-title">💾 Data Management</span></div>
        <div class="grid-3">
          <div class="stat-block text-center"><div class="text-xs text-muted mb-1">Analyses</div><div class="font-bold text-lg">${state.analyses.length}</div></div>
          <div class="stat-block text-center"><div class="text-xs text-muted mb-1">Storage</div><div class="font-bold text-lg">${estimateStorage()}</div></div>
          <div class="stat-block text-center"><div class="text-xs text-muted mb-1">AI Status</div><div class="font-bold text-lg" id="ai-status-label">Checking...</div></div>
        </div>
        <div class="flex flex-wrap gap-3 mt-6">
          <button id="export-btn" class="btn btn-secondary">📤 Export All Data</button>
          <label class="btn btn-secondary" style="cursor:pointer;">📥 Import Data<input type="file" id="import-file" accept=".json" style="display:none;"/></label>
          <button id="clear-history-btn" class="btn btn-ghost">🗑️ Clear History</button>
          <button id="nuclear-btn" class="btn btn-danger">☢️ Delete Everything</button>
        </div>
      </div>

      <!-- About -->
      <div class="card mt-4">
        <div class="card-header"><span class="card-title">ℹ️ About ClearView</span></div>
        <p class="text-sm text-muted" style="line-height:1.8;">
          <strong class="text-gradient">ClearView v1.0</strong> is a privacy-first tool that protects you from social media algorithmic manipulation. It detects 18 propaganda techniques, scores content on multiple bias axes, checks source credibility against a database of 60+ outlets, and identifies echo chamber patterns — all running locally on your device.
        </p>
        <div class="flex flex-wrap gap-2 mt-4">
          <span class="tag">Privacy-First</span><span class="tag">18 Propaganda Techniques</span><span class="tag">Multi-Axis Bias</span>
          <span class="tag">60+ Source Database</span><span class="tag">Echo Chamber Detection</span><span class="tag">Optional AI</span>
        </div>
      </div>
    </div>`;

  // AI status check
  isAIAvailable().then(available => {
    const statusEl = document.getElementById('ai-status');
    const label = document.getElementById('ai-status-label');
    const removeBtn = document.getElementById('remove-key-btn');
    if (available) {
      statusEl.innerHTML = '<p class="text-sm text-safe">✅ AI integration is active. Deep analysis available on the Feed Analyzer page.</p>';
      statusEl.style.borderColor = 'rgba(16,185,129,0.2)';
      label.textContent = 'Active';
      label.style.color = '#00ff41';
      removeBtn.style.display = '';
    } else {
      statusEl.innerHTML = '<p class="text-sm text-muted">No API key configured. All analysis runs locally.</p>';
      label.textContent = 'Local Only';
      label.style.color = '#005500';
    }
  });

  // Bind events
  document.getElementById('save-key-btn').addEventListener('click', async () => {
    const key = document.getElementById('api-key-input').value.trim();
    if (!key) return;
    await saveApiKey(key);
    document.getElementById('api-key-input').value = '';
    renderSettings();
  });
  document.getElementById('remove-key-btn').addEventListener('click', async () => {
    await removeApiKey();
    renderSettings();
  });
  document.getElementById('sensitivity-select').addEventListener('change', (e) => {
    updateState('settings.sensitivityLevel', e.target.value);
  });
  document.getElementById('export-btn').addEventListener('click', () => exportAllData());
  document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const { importData } = require('../store.js');
      // Dynamic import workaround
      import('../store.js').then(mod => { mod.importData(evt.target.result); renderSettings(); });
    };
    reader.readAsText(file);
  });
  document.getElementById('clear-history-btn').addEventListener('click', () => {
    if (confirm('Clear all analysis history? This cannot be undone.')) { clearAnalyses(); renderSettings(); }
  });
  document.getElementById('nuclear-btn').addEventListener('click', () => {
    if (confirm('⚠️ DELETE ALL DATA including API keys, history, and preferences? This cannot be undone!')) {
      nuclearDelete(); renderSettings();
      // Update privacy indicator
      const privInd = document.getElementById('privacy-indicator');
      if (privInd) { privInd.classList.remove('ai-mode'); privInd.querySelector('span').textContent = 'Local Mode'; }
    }
  });
}

function estimateStorage() {
  let total = 0;
  for (let key in localStorage) {
    if (key.startsWith('clearview')) { total += localStorage[key].length * 2; }
  }
  if (total < 1024) return `${total} B`;
  if (total < 1048576) return `${(total / 1024).toFixed(1)} KB`;
  return `${(total / 1048576).toFixed(1)} MB`;
}
