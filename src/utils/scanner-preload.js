// ClearView — Scanner Preload Script
// Injected into webview to analyze social media posts in real-time
// Communicates with parent via window.postMessage

(function() {
  'use strict';

  const CLEARVIEW_ID = 'clearview-scanner';

  // ==========================================
  // Propaganda Detection Engine
  // ==========================================
  const PROPAGANDA_PATTERNS = {
    loaded_language: {
      label: 'Loaded Language',
      patterns: [
        /\b(destroy|devastating|catastroph|radical|extreme|corrupt|evil|disgusting|horrif|terrif|outrag|shameful|shocking|unbelievable|insane|crazy|unacceptable|appalling|disgrace)\b/gi,
      ],
      weight: 3,
    },
    name_calling: {
      label: 'Name Calling',
      patterns: [
        /\b(libtard|deplorable|snowflake|nazi|fascist|communist|marxist|sheep|puppet|traitor|extremist|radical|thug|parasite|shill|bot|troll)\b/gi,
      ],
      weight: 4,
    },
    appeal_to_fear: {
      label: 'Appeal to Fear',
      patterns: [
        /\b(if we don.t act|our children|future.*danger|too late|before it.s|threat to|crisis|emergency|collapse|invasion|end of|death of)\b/gi,
      ],
      weight: 4,
    },
    bandwagon: {
      label: 'Bandwagon',
      patterns: [
        /\b(everyone knows|everybody|millions of people|the people|real americans|wake up|open your eyes|silent majority)\b/gi,
      ],
      weight: 3,
    },
    exaggeration: {
      label: 'Exaggeration',
      patterns: [
        /\b(always|never|every single|worst ever|best ever|greatest|most dangerous|all time|in history|unprecedented|literally)\b/gi,
      ],
      weight: 2,
    },
    engagement_bait: {
      label: 'Engagement Bait',
      patterns: [
        /\b(share (this|if|before)|retweet|like if you|tag someone|comment below|bet you won.t|they don.t want you to|must see|won.t believe)\b/gi,
      ],
      weight: 3,
    },
    false_dilemma: {
      label: 'False Dilemma',
      patterns: [
        /\b(either.*or|you.re (either|with)|if you.re not.*you.re|pick a side|no middle ground|only two)\b/gi,
      ],
      weight: 4,
    },
    appeal_to_authority: {
      label: 'Appeal to Authority',
      patterns: [
        /\b(experts say|scientists agree|studies show|research proves|doctors recommend|top.*say)\b/gi,
      ],
      weight: 2,
    },
  };

  function analyzeText(text) {
    if (!text || text.length < 20) return null;

    const detections = [];
    let totalScore = 0;

    for (const [key, technique] of Object.entries(PROPAGANDA_PATTERNS)) {
      for (const pattern of technique.patterns) {
        const matches = text.match(pattern);
        if (matches) {
          totalScore += matches.length * technique.weight;
          detections.push({
            technique: technique.label,
            matches: matches.length,
            examples: matches.slice(0, 3),
          });
        }
      }
    }

    const score = Math.min(100, Math.round(totalScore * 3));
    if (score < 10) return null;

    return {
      score,
      level: score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low',
      detections,
      techniqueCount: detections.length,
      text: text.slice(0, 200),
    };
  }

  // ==========================================
  // Platform Detection & Post Selectors
  // ==========================================
  const PLATFORM_CONFIG = {
    'twitter.com': {
      postSelector: 'article[data-testid="tweet"]',
      textSelector: '[data-testid="tweetText"]',
      platform: 'Twitter / X',
    },
    'x.com': {
      postSelector: 'article[data-testid="tweet"]',
      textSelector: '[data-testid="tweetText"]',
      platform: 'Twitter / X',
    },
    'facebook.com': {
      postSelector: '[data-pagelet*="FeedUnit"], [role="article"]',
      textSelector: '[data-ad-preview="message"], [dir="auto"]',
      platform: 'Facebook',
    },
    'instagram.com': {
      postSelector: 'article',
      textSelector: 'span[dir="auto"]',
      platform: 'Instagram',
    },
    'reddit.com': {
      postSelector: 'shreddit-post, [data-testid="post-container"], .Post',
      textSelector: '[slot="text-body"], [data-click-id="text"] p, .RichTextJSON-root',
      platform: 'Reddit',
    },
    'tiktok.com': {
      postSelector: '[data-e2e="recommend-list-item-container"]',
      textSelector: '[data-e2e="video-desc"]',
      platform: 'TikTok',
    },
    'youtube.com': {
      postSelector: 'ytd-rich-item-renderer, ytd-compact-video-renderer',
      textSelector: '#video-title, #description-text',
      platform: 'YouTube',
    },
  };

  function getPlatformConfig() {
    const hostname = window.location.hostname.replace('www.', '');
    return PLATFORM_CONFIG[hostname] || null;
  }

  // ==========================================
  // Overlay Badge Rendering
  // ==========================================

  // Inject overlay CSS
  function injectStyles() {
    if (document.getElementById('clearview-scanner-css')) return;
    const style = document.createElement('style');
    style.id = 'clearview-scanner-css';
    style.textContent = `
      .cv-scan-badge {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 99999;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 2px;
        font-family: 'JetBrains Mono', 'Consolas', monospace;
        font-size: 11px;
        cursor: pointer;
        transition: all 0.2s;
        backdrop-filter: blur(8px);
      }
      .cv-scan-badge--low {
        background: rgba(0,255,65,0.12);
        border: 1px solid rgba(0,255,65,0.3);
        color: #00ff41;
      }
      .cv-scan-badge--medium {
        background: rgba(204,255,0,0.12);
        border: 1px solid rgba(204,255,0,0.4);
        color: #ccff00;
      }
      .cv-scan-badge--high {
        background: rgba(255,0,64,0.15);
        border: 1px solid rgba(255,0,64,0.5);
        color: #ff0040;
        animation: cv-pulse 2s infinite;
      }
      @keyframes cv-pulse {
        0%, 100% { box-shadow: 0 0 4px rgba(255,0,64,0.2); }
        50% { box-shadow: 0 0 12px rgba(255,0,64,0.4); }
      }
      .cv-scan-badge:hover { transform: scale(1.05); }
      .cv-scan-badge__detail {
        display: none;
        position: absolute;
        top: 100%;
        right: 0;
        margin-top: 4px;
        background: rgba(0,0,0,0.95);
        border: 1px solid rgba(0,255,65,0.2);
        padding: 10px 14px;
        min-width: 220px;
        font-size: 10px;
        line-height: 1.6;
        color: #00cc33;
      }
      .cv-scan-badge:hover .cv-scan-badge__detail { display: block; }
      .cv-scan-badge__title { color: #00ff41; font-weight: 700; margin-bottom: 4px; letter-spacing: 0.1em; }
      .cv-scan-technique { display: flex; justify-content: space-between; padding: 2px 0; border-bottom: 1px solid rgba(0,255,65,0.08); }
      .cv-scan-technique__name { color: #008f11; }
      .cv-scan-technique__count { color: #00ff41; }
      .cv-flagged--high { outline: 1px solid rgba(255,0,64,0.25) !important; }
      .cv-flagged--medium { outline: 1px solid rgba(204,255,0,0.15) !important; }
    `;
    document.head.appendChild(style);
  }

  function createBadge(analysis) {
    const badge = document.createElement('div');
    badge.className = `cv-scan-badge cv-scan-badge--${analysis.level}`;
    badge.setAttribute('data-clearview-scan', 'true');

    const icon = analysis.level === 'high' ? '⚠' : analysis.level === 'medium' ? '⚡' : 'ℹ';

    badge.innerHTML = `
      <span>${icon} ${analysis.score}</span>
      <div class="cv-scan-badge__detail">
        <div class="cv-scan-badge__title">▸ CLEARVIEW SCAN</div>
        <div>${analysis.techniqueCount} technique${analysis.techniqueCount > 1 ? 's' : ''} detected</div>
        ${analysis.detections.map(d => `
          <div class="cv-scan-technique">
            <span class="cv-scan-technique__name">${d.technique}</span>
            <span class="cv-scan-technique__count">${d.matches}×</span>
          </div>
        `).join('')}
      </div>
    `;
    return badge;
  }

  // ==========================================
  // Feed Scanner
  // ==========================================
  const processedPosts = new WeakSet();
  let stats = { scanned: 0, flagged: 0, high: 0, medium: 0, low: 0 };

  function scanFeed() {
    const config = getPlatformConfig();
    if (!config) return;

    const posts = document.querySelectorAll(config.postSelector);

    for (const post of posts) {
      if (processedPosts.has(post)) continue;
      processedPosts.add(post);

      const textElements = post.querySelectorAll(config.textSelector);
      let text = '';
      textElements.forEach(el => { text += el.textContent + ' '; });
      text = text.trim();

      if (!text || text.length < 20) continue;

      stats.scanned++;
      const analysis = analyzeText(text);

      if (analysis) {
        stats.flagged++;
        stats[analysis.level]++;

        // Add overlay badge
        post.style.position = post.style.position || 'relative';
        const badge = createBadge(analysis);
        post.appendChild(badge);

        if (analysis.level === 'high') {
          post.classList.add('cv-flagged--high');
        } else if (analysis.level === 'medium') {
          post.classList.add('cv-flagged--medium');
        }

        // Report to parent (ClearView app)
        sendToParent('DETECTION', {
          platform: config.platform,
          score: analysis.score,
          level: analysis.level,
          techniques: analysis.detections.map(d => d.technique),
          text: text.slice(0, 200),
          timestamp: Date.now(),
        });
      }

      // Send updated stats
      sendToParent('STATS_UPDATE', { ...stats });
    }
  }

  // ==========================================
  // Communication with Parent
  // ==========================================
  function sendToParent(type, data) {
    const message = { source: CLEARVIEW_ID, type, data };
    try {
      window.parent.postMessage(message, '*');
    } catch {}
    // Also emit via console.log for Electron webview context
    // (when injected via executeJavaScript, there's no ipcRenderer access)
    try {
      console.log('[CLEARVIEW_IPC]' + JSON.stringify(message));
    } catch {}
  }

  // Listen for commands from parent
  window.addEventListener('message', (event) => {
    if (event.data?.target !== CLEARVIEW_ID) return;
    switch (event.data.command) {
      case 'RESCAN':
        processedPosts.clear?.();
        scanFeed();
        break;
      case 'GET_STATS':
        sendToParent('STATS_UPDATE', { ...stats });
        break;
    }
  });

  // ==========================================
  // Mutation Observer
  // ==========================================
  function startObserver() {
    const observer = new MutationObserver((mutations) => {
      let hasNew = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) { hasNew = true; break; }
      }
      if (hasNew) {
        clearTimeout(startObserver._t);
        startObserver._t = setTimeout(scanFeed, 400);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ==========================================
  // Initialize
  // ==========================================
  function init() {
    const config = getPlatformConfig();
    sendToParent('READY', {
      platform: config?.platform || window.location.hostname,
      url: window.location.href,
    });

    if (config) {
      injectStyles();
      scanFeed();
      startObserver();
      setInterval(scanFeed, 5000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 500);
  }
})();
