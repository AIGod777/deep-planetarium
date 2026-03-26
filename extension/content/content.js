// ClearView Extension — Content Script
// Runs on social media pages to analyze feed content in real-time

(function() {
  'use strict';

  // ==========================================
  // Propaganda Detection (Lightweight Version)
  // ==========================================
  const PROPAGANDA_PATTERNS = {
    loaded_language: {
      label: 'Loaded Language',
      patterns: [
        /\b(destroy|devastating|catastroph|radical|extreme|corrupt|evil|disgusting|horrif|terrif|outrag|shameful|shocking|unbelievable|insane|crazy|unacceptable)\b/gi,
      ],
      weight: 3,
    },
    name_calling: {
      label: 'Name Calling',
      patterns: [
        /\b(libtard|deplorable|snowflake|nazi|fascist|communist|marxist|sheep|puppet|traitor|extremist|radical|thug|parasite)\b/gi,
      ],
      weight: 4,
    },
    appeal_to_fear: {
      label: 'Appeal to Fear',
      patterns: [
        /\b(if we don.t act|our children|future.*danger|too late|before it.s|threat to|crisis|emergency|collapse|invasion)\b/gi,
      ],
      weight: 4,
    },
    bandwagon: {
      label: 'Bandwagon',
      patterns: [
        /\b(everyone knows|everybody|millions of people|the people|real americans|wake up|open your eyes)\b/gi,
      ],
      weight: 3,
    },
    exaggeration: {
      label: 'Exaggeration',
      patterns: [
        /\b(always|never|every single|worst ever|best ever|greatest|most dangerous|all time|in history|unprecedented)\b/gi,
      ],
      weight: 2,
    },
    engagement_bait: {
      label: 'Engagement Bait',
      patterns: [
        /\b(share (this|if|before)|retweet|like if you|tag someone|comment below|bet you won.t|they don.t want you to)\b/gi,
      ],
      weight: 3,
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

    // Normalize to 0-100
    const score = Math.min(100, Math.round(totalScore * 3));
    
    if (score < 15) return null; // Below threshold
    
    return {
      score,
      level: score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low',
      detections,
      techniqueCount: detections.length,
    };
  }

  // ==========================================
  // Platform-Specific Post Selectors
  // ==========================================
  const PLATFORM_CONFIG = {
    'twitter.com': {
      postSelector: 'article[data-testid="tweet"]',
      textSelector: '[data-testid="tweetText"]',
      platform: 'twitter',
    },
    'x.com': {
      postSelector: 'article[data-testid="tweet"]',
      textSelector: '[data-testid="tweetText"]',
      platform: 'twitter',
    },
    'facebook.com': {
      postSelector: '[data-pagelet*="FeedUnit"], [role="article"]',
      textSelector: '[data-ad-preview="message"], [dir="auto"]',
      platform: 'facebook',
    },
    'instagram.com': {
      postSelector: 'article',
      textSelector: 'span[dir="auto"]',
      platform: 'instagram',
    },
    'reddit.com': {
      postSelector: 'shreddit-post, [data-testid="post-container"]',
      textSelector: '[slot="text-body"], [data-click-id="text"] p',
      platform: 'reddit',
    },
    'tiktok.com': {
      postSelector: '[data-e2e="recommend-list-item-container"]',
      textSelector: '[data-e2e="video-desc"]',
      platform: 'tiktok',
    },
    'youtube.com': {
      postSelector: 'ytd-rich-item-renderer, ytd-compact-video-renderer',
      textSelector: '#video-title, #description-text',
      platform: 'youtube',
    },
  };

  // Detect current platform
  function getPlatformConfig() {
    const hostname = window.location.hostname.replace('www.', '');
    return PLATFORM_CONFIG[hostname] || null;
  }

  // ==========================================
  // Overlay Rendering
  // ==========================================
  function createOverlayBadge(analysis) {
    const badge = document.createElement('div');
    badge.className = `clearview-badge clearview-badge--${analysis.level}`;
    badge.setAttribute('data-clearview', 'true');
    
    const icon = analysis.level === 'high' ? '⚠' : analysis.level === 'medium' ? '⚡' : 'ℹ';
    
    badge.innerHTML = `
      <div class="clearview-badge__icon">${icon}</div>
      <div class="clearview-badge__score">${analysis.score}</div>
      <div class="clearview-badge__expand">
        <div class="clearview-badge__title">ClearView Alert</div>
        <div class="clearview-badge__detail">${analysis.techniqueCount} technique${analysis.techniqueCount > 1 ? 's' : ''} detected</div>
        <div class="clearview-badge__techniques">
          ${analysis.detections.map(d => `
            <div class="clearview-technique">
              <span class="clearview-technique__name">${d.technique}</span>
              <span class="clearview-technique__count">${d.matches}×</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    
    return badge;
  }

  // ==========================================
  // Feed Scanner
  // ==========================================
  const processedPosts = new WeakSet();
  let settings = null;

  async function loadSettings() {
    try {
      settings = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
    } catch {
      settings = { enabled: true, showOverlays: true, minScoreToFlag: 30 };
    }
  }

  function scanFeed() {
    const config = getPlatformConfig();
    if (!config || !settings?.enabled) return;

    const posts = document.querySelectorAll(config.postSelector);
    
    for (const post of posts) {
      if (processedPosts.has(post)) continue;
      processedPosts.add(post);

      // Extract post text
      const textElements = post.querySelectorAll(config.textSelector);
      let text = '';
      textElements.forEach(el => { text += el.textContent + ' '; });
      text = text.trim();

      if (!text || text.length < 30) continue;

      const analysis = analyzeText(text);
      
      if (analysis && analysis.score >= (settings.minScoreToFlag || 30)) {
        // Add visual overlay
        if (settings.showOverlays) {
          post.style.position = post.style.position || 'relative';
          const badge = createOverlayBadge(analysis);
          post.appendChild(badge);
          
          // Add border glow based on severity
          if (analysis.level === 'high') {
            post.classList.add('clearview-flagged--high');
          } else if (analysis.level === 'medium') {
            post.classList.add('clearview-flagged--medium');
          }
        }

        // Report to background
        try {
          chrome.runtime.sendMessage({ type: 'INCREMENT_STATS', stat: 'analyzed' });
          chrome.runtime.sendMessage({ type: 'INCREMENT_STATS', stat: 'flagged' });
        } catch {}
      } else {
        try {
          chrome.runtime.sendMessage({ type: 'INCREMENT_STATS', stat: 'analyzed' });
        } catch {}
      }
    }
  }

  // ==========================================
  // Mutation Observer (Watch for new posts)
  // ==========================================
  function startObserver() {
    const observer = new MutationObserver((mutations) => {
      let hasNewNodes = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          hasNewNodes = true;
          break;
        }
      }
      if (hasNewNodes) {
        // Debounce scanning
        clearTimeout(startObserver._timer);
        startObserver._timer = setTimeout(scanFeed, 300);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return observer;
  }

  // ==========================================
  // Initialize
  // ==========================================
  async function init() {
    await loadSettings();
    
    if (!settings?.enabled) {
      console.log('[ClearView] Extension disabled by user');
      return;
    }

    const config = getPlatformConfig();
    if (!config) {
      console.log('[ClearView] Unsupported platform');
      return;
    }

    console.log(`[ClearView] Active on ${config.platform} — scanning feed...`);
    
    // Initial scan
    scanFeed();
    
    // Watch for dynamically loaded content
    startObserver();
    
    // Re-scan periodically for platforms that replace DOM
    setInterval(scanFeed, 5000);
  }

  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
