// ClearView — Live Social Media Scanner Page
import { escapeHtml } from '../utils/text.js';

// Platform configs for quick-launch
const PLATFORMS = [
  { id: 'twitter', name: 'Twitter / X', url: 'https://x.com/home', icon: '𝕏', color: '#00ff41' },
  { id: 'facebook', name: 'Facebook', url: 'https://www.facebook.com', icon: 'f', color: '#00cc33' },
  { id: 'instagram', name: 'Instagram', url: 'https://www.instagram.com', icon: '📷', color: '#00ff41' },
  { id: 'reddit', name: 'Reddit', url: 'https://www.reddit.com', icon: 'R', color: '#00cc33' },
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com', icon: '▶', color: '#00ff41' },
  { id: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com', icon: '♪', color: '#00cc33' },
];

// Scanner state
let scannerState = {
  active: false,
  platform: null,
  scanned: 0,
  flagged: 0,
  high: 0,
  medium: 0,
  low: 0,
  detections: [],
};

// Check if running in Electron
function isElectron() {
  return typeof window !== 'undefined' && (
    window.process?.versions?.electron ||
    navigator.userAgent.includes('Electron')
  );
}

export function renderLiveScanner(container) {
  scannerState = { active: false, platform: null, scanned: 0, flagged: 0, high: 0, medium: 0, low: 0, detections: [] };

  container.innerHTML = `
    <div class="scanner-layout">
      <!-- Left: Browser Panel -->
      <div class="scanner-main">
        <!-- Platform Bar -->
        <div class="scanner-platform-bar">
          ${PLATFORMS.map(p => `
            <button class="scanner-platform-btn" data-platform="${p.id}" data-url="${escapeHtml(p.url)}"
              id="platform-${p.id}">
              <span class="scanner-platform-icon">${p.icon}</span>
              <span class="scanner-platform-name">${p.name}</span>
            </button>
          `).join('')}
          <div class="scanner-url-bar" style="flex:1;margin-left:8px;">
            <input type="text" id="scanner-url" class="form-input" style="width:100%;font-size:var(--text-xs);padding:6px 10px;"
              placeholder="Enter any URL to scan..." />
          </div>
        </div>

        <!-- Browser Area -->
        <div class="scanner-browser" id="scanner-browser">
          ${renderWelcomeState()}
        </div>
      </div>

      <!-- Right: Analysis Sidebar -->
      <div class="scanner-sidebar">
        <div class="scanner-sidebar-header">
          <div class="scanner-status" id="scanner-status">
            <span class="scanner-status-dot scanner-status-dot--idle"></span>
            <span>STANDBY</span>
          </div>
        </div>

        <!-- Live Stats -->
        <div class="scanner-stats">
          <div class="scanner-stat">
            <div class="scanner-stat-value" id="stat-scanned">0</div>
            <div class="scanner-stat-label">Scanned</div>
          </div>
          <div class="scanner-stat">
            <div class="scanner-stat-value" id="stat-flagged">0</div>
            <div class="scanner-stat-label">Flagged</div>
          </div>
          <div class="scanner-stat">
            <div class="scanner-stat-value" id="stat-rate">0%</div>
            <div class="scanner-stat-label">Flag Rate</div>
          </div>
        </div>

        <!-- Severity Breakdown -->
        <div class="scanner-severity" id="scanner-severity">
          <div class="scanner-severity-row">
            <span class="scanner-sev-dot" style="background:#ff0040"></span>
            <span>High</span>
            <span class="scanner-sev-count" id="sev-high">0</span>
          </div>
          <div class="scanner-severity-row">
            <span class="scanner-sev-dot" style="background:#ccff00"></span>
            <span>Medium</span>
            <span class="scanner-sev-count" id="sev-medium">0</span>
          </div>
          <div class="scanner-severity-row">
            <span class="scanner-sev-dot" style="background:#00ff41"></span>
            <span>Low</span>
            <span class="scanner-sev-count" id="sev-low">0</span>
          </div>
        </div>

        <!-- Detection Feed -->
        <div class="scanner-section-title">LIVE DETECTIONS</div>
        <div class="scanner-feed" id="scanner-feed">
          <div class="scanner-feed-empty">
            Detections will appear here in real-time as you browse.
          </div>
        </div>
      </div>
    </div>
  `;

  // === Event Binding ===

  // Platform buttons
  container.querySelectorAll('.scanner-platform-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const url = btn.dataset.url;
      const platform = btn.dataset.platform;

      // Highlight active
      container.querySelectorAll('.scanner-platform-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      launchScanner(url, platform, container);
    });
  });

  // URL bar
  const urlInput = container.querySelector('#scanner-url');
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      let url = urlInput.value.trim();
      if (!url) return;
      if (!url.startsWith('http')) url = 'https://' + url;
      container.querySelectorAll('.scanner-platform-btn').forEach(b => b.classList.remove('active'));
      launchScanner(url, 'custom', container);
    }
  });

  // Listen for messages from webview/iframe
  window.addEventListener('message', handleScannerMessage);
}

export function cleanupLiveScanner() {
  window.removeEventListener('message', handleScannerMessage);
  scannerState.detections = [];
  scannerState.active = false;
}

function handleScannerMessage(event) {
  const data = event.data;
  if (data?.source !== 'clearview-scanner') return;

  switch (data.type) {
    case 'STATS_UPDATE':
      updateStats(data.data);
      break;
    case 'DETECTION':
      addDetection(data.data);
      break;
    case 'READY':
      updateStatus('SCANNING', data.data?.platform || 'Unknown');
      break;
  }
}

function renderWelcomeState() {
  return `
    <div class="scanner-welcome">
      <div class="scanner-welcome-icon">🔍</div>
      <h3 class="scanner-welcome-title">LIVE SCANNER</h3>
      <p class="scanner-welcome-text">
        Select a platform above to browse your social media feed while ClearView scans 
        for propaganda, bias, and manipulation in real-time.
      </p>
      <div class="scanner-welcome-features">
        <div class="scanner-feature">
          <span class="scanner-feature-icon">🌐</span>
          <div>
            <div class="scanner-feature-title">Embedded Browser</div>
            <div class="scanner-feature-desc">Browse without leaving the app</div>
          </div>
        </div>
        <div class="scanner-feature">
          <span class="scanner-feature-icon">🛡</span>
          <div>
            <div class="scanner-feature-title">Real-Time Protection</div>
            <div class="scanner-feature-desc">Posts analyzed as you scroll</div>
          </div>
        </div>
        <div class="scanner-feature">
          <span class="scanner-feature-icon">🔒</span>
          <div>
            <div class="scanner-feature-title">Privacy-First</div>
            <div class="scanner-feature-desc">All analysis runs locally on your machine</div>
          </div>
        </div>
        <div class="scanner-feature">
          <span class="scanner-feature-icon">👁</span>
          <div>
            <div class="scanner-feature-title">8 Detection Techniques</div>
            <div class="scanner-feature-desc">Loaded language, fear appeals, false dilemmas & more</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function launchScanner(url, platform, container) {
  const browserEl = container.querySelector('#scanner-browser');
  scannerState.active = true;
  scannerState.platform = platform;

  const platformName = PLATFORMS.find(p => p.id === platform)?.name || url;
  updateStatus('CONNECTING', platformName);

  if (isElectron()) {
    // Electron: use webview with IPC-resolved preload path
    const setupWebview = async () => {
      let preloadAttr = 'src/utils/scanner-preload.js';
      try {
        if (window.clearviewAPI) {
          preloadAttr = await window.clearviewAPI.getPreloadPath();
        }
      } catch {}

      browserEl.innerHTML = `
        <webview id="scanner-webview"
          src="${escapeHtml(url)}"
          preload="file://${preloadAttr}"
          style="width:100%;height:100%;border:none;"
          allowpopups
          partition="persist:clearview-scanner">
        </webview>
      `;

      const webview = browserEl.querySelector('#scanner-webview');
      webview.addEventListener('dom-ready', async () => {
        try {
          let script = '';
          if (window.clearviewAPI) {
            script = await window.clearviewAPI.getScannerScript();
          }
          if (!script) {
            // Fallback to HTTP fetch (works in dev mode with Vite server)
            try {
              const resp = await fetch('/src/utils/scanner-preload.js');
              if (resp.ok) script = await resp.text();
            } catch {}
          }
          if (script) {
            webview.executeJavaScript(script);
          }
        } catch (err) {
          console.warn('ClearView: Failed to inject scanner preload:', err.message);
        }
      });

      webview.addEventListener('ipc-message', (event) => {
        handleScannerMessage({ data: event.args[0] });
      });

      // Also listen for console-message as IPC fallback
      // (scanner-preload.js logs [CLEARVIEW_IPC]{json} when injected via executeJavaScript)
      webview.addEventListener('console-message', (event) => {
        const msg = event.message;
        if (msg && msg.startsWith('[CLEARVIEW_IPC]')) {
          try {
            const payload = JSON.parse(msg.slice('[CLEARVIEW_IPC]'.length));
            handleScannerMessage({ data: payload });
          } catch {}
        }
      });
    };
    setupWebview();
  } else {
    // Browser mode: embed iframe via path-based reverse proxy
    // Known platforms get clean proxy paths, custom URLs use the generic proxy
    const knownPlatform = PLATFORMS.find(p => p.id === platform);
    const proxyUrl = knownPlatform ? `/proxy/${platform}/` : `/api/proxy?url=${encodeURIComponent(url)}`;

    browserEl.innerHTML = `
      <div class="scanner-iframe-wrapper">
        <div class="scanner-iframe-toolbar">
          <div class="scanner-iframe-url-display">
            <span class="scanner-status-dot scanner-status-dot--connecting"></span>
            <span class="scanner-iframe-url-text">${escapeHtml(url)}</span>
          </div>
          <div class="scanner-iframe-controls">
            <button id="scanner-rescan" class="btn btn-secondary" style="font-size:10px;padding:3px 10px;">↻ Rescan</button>
            <button id="scanner-open-ext" class="btn btn-secondary" style="font-size:10px;padding:3px 10px;">↗ External</button>
            <button id="scanner-run-demo" class="btn btn-secondary scanner-demo-btn" style="font-size:10px;padding:3px 10px;">▸ Demo</button>
          </div>
        </div>
        <iframe id="scanner-iframe"
          src="${escapeHtml(proxyUrl)}"
          style="width:100%;flex:1;border:none;background:#fff;"
          referrerpolicy="no-referrer"
          loading="eager">
        </iframe>
        <div id="scanner-iframe-fallback" class="scanner-iframe-fallback" style="display:none;">
          <div class="scanner-iframe-fallback-content">
            <span style="font-size:28px;">🔒</span>
            <p style="font-size:var(--text-sm);color:#00ff41;margin:12px 0 4px;">This site uses advanced embed protection</p>
            <p>Some platforms use client-side JavaScript to prevent embedding.
            For full embedded browsing of all platforms, run as a desktop app:</p>
            <div style="background:rgba(0,255,65,0.05);border:1px solid rgba(0,255,65,0.15);padding:8px 12px;margin:12px 0;font-family:var(--font-mono);font-size:10px;color:#00ff41;text-align:left;">
              $ npm run electron
            </div>
            <div class="scanner-iframe-fallback-actions">
              <a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="btn btn-primary" style="font-size:var(--text-xs);">
                ↗ Open in New Tab
              </a>
              <button class="btn btn-secondary scanner-demo-btn" style="font-size:var(--text-xs);">
                ▸ Run Demo Scan
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const iframe = browserEl.querySelector('#scanner-iframe');
    const fallback = browserEl.querySelector('#scanner-iframe-fallback');

    function showFallback() {
      iframe.style.display = 'none';
      fallback.style.display = 'flex';
      updateStatus('BLOCKED', platformName);
    }

    // Detect if iframe fails to load (site blocks embedding)
    let loadTimeout = setTimeout(() => {
      // If iframe has no content after timeout, show fallback
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!iframeDoc || !iframeDoc.body || iframeDoc.body.innerHTML.length < 100) {
          showFallback();
        }
      } catch {
        // Cross-origin — iframe loaded something (might be working via proxy)
        updateStatus('SCANNING', platformName);
      }
    }, 8000);

    iframe.addEventListener('load', () => {
      clearTimeout(loadTimeout);
      updateStatus('SCANNING', platformName);

      // Try to inject scanner preload into the iframe (same-origin only)
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (iframeDoc && iframeDoc.body) {
          fetch('/src/utils/scanner-preload.js')
            .then(r => { if (!r.ok) throw new Error('Not found'); return r.text(); })
            .then(script => {
              try {
                const scriptEl = iframeDoc.createElement('script');
                scriptEl.textContent = script;
                iframeDoc.body.appendChild(scriptEl);
              } catch {}
            })
            .catch(() => {});
        }
      } catch {
        // Cross-origin — can't inject; demo mode available as fallback
      }
    });

    iframe.addEventListener('error', () => {
      clearTimeout(loadTimeout);
      iframe.style.display = 'none';
      fallback.style.display = 'flex';
      updateStatus('BLOCKED', platformName);
    });

    // Rescan button
    browserEl.querySelector('#scanner-rescan')?.addEventListener('click', () => {
      iframe.src = iframe.src; // reload
    });

    // Open external button
    browserEl.querySelector('#scanner-open-ext')?.addEventListener('click', () => {
      window.open(url, '_blank', 'noopener');
    });

    // Demo scanner setup for both toolbar and fallback demo buttons
    setupDemoScanner(container);
  }
}

// === Stats & Detection Updates ===

function updateStats(stats) {
  scannerState = { ...scannerState, ...stats };

  const scannedEl = document.getElementById('stat-scanned');
  const flaggedEl = document.getElementById('stat-flagged');
  const rateEl = document.getElementById('stat-rate');
  const highEl = document.getElementById('sev-high');
  const mediumEl = document.getElementById('sev-medium');
  const lowEl = document.getElementById('sev-low');

  if (scannedEl) scannedEl.textContent = stats.scanned || 0;
  if (flaggedEl) flaggedEl.textContent = stats.flagged || 0;
  if (rateEl) rateEl.textContent = stats.scanned > 0 ? Math.round((stats.flagged / stats.scanned) * 100) + '%' : '0%';
  if (highEl) highEl.textContent = stats.high || 0;
  if (mediumEl) mediumEl.textContent = stats.medium || 0;
  if (lowEl) lowEl.textContent = stats.low || 0;
}

function addDetection(detection) {
  scannerState.detections.unshift(detection);
  if (scannerState.detections.length > 50) scannerState.detections.length = 50;

  const feedEl = document.getElementById('scanner-feed');
  if (!feedEl) return;

  // Remove empty state
  const emptyEl = feedEl.querySelector('.scanner-feed-empty');
  if (emptyEl) emptyEl.remove();

  const color = detection.level === 'high' ? '#ff0040' : detection.level === 'medium' ? '#ccff00' : '#00ff41';
  const icon = detection.level === 'high' ? '⚠' : detection.level === 'medium' ? '⚡' : 'ℹ';

  const item = document.createElement('div');
  item.className = 'scanner-detection';
  item.innerHTML = `
    <div class="scanner-detection-header">
      <span style="color:${color}">${icon} ${detection.score}</span>
      <span class="scanner-detection-time">${new Date(detection.timestamp).toLocaleTimeString()}</span>
    </div>
    <div class="scanner-detection-text">${escapeHtml(detection.text || '').slice(0, 120)}...</div>
    <div class="scanner-detection-techniques">
      ${(detection.techniques || []).map(t => `<span class="scanner-tech-tag">${t}</span>`).join('')}
    </div>
  `;

  feedEl.insertBefore(item, feedEl.firstChild);

  // Keep max 50 items in DOM
  while (feedEl.children.length > 50) {
    feedEl.removeChild(feedEl.lastChild);
  }
}

function updateStatus(status, platformName) {
  const statusEl = document.getElementById('scanner-status');
  if (!statusEl) return;

  const dotClass = status === 'SCANNING' ? 'active' : status === 'CONNECTING' ? 'connecting' : status === 'MONITORING' ? 'active' : status === 'DEMO MODE' ? 'connecting' : status === 'COMPLETE' ? 'active' : status === 'BLOCKED' ? 'idle' : 'idle';

  statusEl.innerHTML = `
    <span class="scanner-status-dot scanner-status-dot--${dotClass}"></span>
    <span>${status}</span>
    ${platformName ? `<span style="color:var(--text-tertiary);margin-left:4px;">· ${escapeHtml(platformName)}</span>` : ''}
  `;
}

// === Demo Scanner (for browser mode without extension) ===
function setupDemoScanner(container) {
  // Bind ALL demo buttons (toolbar + fallback panel)
  const demoBtns = container.querySelectorAll('.scanner-demo-btn');
  if (!demoBtns.length) return;

  const demoTexts = [
    { text: 'BREAKING: The radical extremists are DESTROYING our country. If we don\'t act NOW, it will be too late for our children!', level: 'high' },
    { text: 'Everyone knows the mainstream media is lying to you. Wake up and open your eyes before it\'s too late!', level: 'high' },
    { text: 'Share this before they delete it! They don\'t want you to know the truth about what\'s really happening.', level: 'medium' },
    { text: 'This is literally the worst thing ever in history. Unprecedented crisis that threatens everything we know.', level: 'medium' },
    { text: 'Studies show that new research may change how we understand climate patterns in the Pacific.', level: 'low' },
    { text: 'The fascist puppet regime is using shill bots to spread propaganda. Real Americans need to fight back!', level: 'high' },
    { text: 'If you\'re not with us, you\'re against us. Pick a side — there\'s no middle ground anymore.', level: 'medium' },
  ];

  function runDemo() {
    // Disable all demo buttons
    demoBtns.forEach(btn => {
      btn.disabled = true;
      btn.textContent = '⏳ Scanning...';
    });

    updateStatus('DEMO MODE', 'Simulated Feed');

    let i = 0;
    const interval = setInterval(() => {
      if (i >= demoTexts.length) {
        clearInterval(interval);
        demoBtns.forEach(btn => {
          btn.disabled = false;
          btn.textContent = '▸ Run Demo Scan';
        });
        updateStatus('COMPLETE', 'Demo finished');
        return;
      }

      const demo = demoTexts[i];
      const techniques = [];
      if (demo.text.match(/radical|extreme|destroy|corrupt/gi)) techniques.push('Loaded Language');
      if (demo.text.match(/fascist|puppet|shill|bot/gi)) techniques.push('Name Calling');
      if (demo.text.match(/if we don.t act|too late|our children|crisis|threat/gi)) techniques.push('Appeal to Fear');
      if (demo.text.match(/everyone knows|wake up|open your eyes|real americans/gi)) techniques.push('Bandwagon');
      if (demo.text.match(/share (this|if)|they don.t want you to/gi)) techniques.push('Engagement Bait');
      if (demo.text.match(/worst ever|in history|unprecedented|literally/gi)) techniques.push('Exaggeration');
      if (demo.text.match(/if you.re not.*you.re|pick a side|no middle ground/gi)) techniques.push('False Dilemma');

      const score = demo.level === 'high' ? 70 + Math.floor(Math.random() * 25) : demo.level === 'medium' ? 35 + Math.floor(Math.random() * 25) : 12 + Math.floor(Math.random() * 15);

      updateStats({
        scanned: i + 1 + Math.floor(Math.random() * 5),
        flagged: i + 1,
        high: demoTexts.slice(0, i + 1).filter(d => d.level === 'high').length,
        medium: demoTexts.slice(0, i + 1).filter(d => d.level === 'medium').length,
        low: demoTexts.slice(0, i + 1).filter(d => d.level === 'low').length,
      });

      addDetection({
        platform: 'Demo',
        score,
        level: demo.level,
        techniques,
        text: demo.text,
        timestamp: Date.now(),
      });

      i++;
    }, 800);
  }

  demoBtns.forEach(btn => btn.addEventListener('click', runDemo));
}
