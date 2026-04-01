// ClearView — RSS Feed Monitor Page
import { FeedMonitor, SUGGESTED_FEEDS, fetchFeed } from '../utils/rss.js';
import { detectPropaganda } from '../engines/PropagandaDetector.js';
import { scoreBias } from '../engines/BiasScorer.js';
import { escapeHtml } from '../utils/text.js';


export function renderRSSMonitor(container) {
  const monitor = new FeedMonitor();
  
  container.innerHTML = `
    <div class="flex flex-col gap-6">
      <!-- Add Feed -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📡 ADD RSS FEED</h2>
        </div>
        <div class="card-body">
          <div class="flex gap-3">
            <input type="text" id="rss-url-input" class="form-input" style="flex:1"
              placeholder="Enter RSS/Atom feed URL (e.g. https://feeds.bbci.co.uk/news/rss.xml)" />
            <button id="rss-add-btn" class="btn btn-primary">+ Add Feed</button>
          </div>
          <p class="text-tertiary mt-2" style="font-size:var(--text-xs)">
            Paste any RSS or Atom feed URL. Content will be analyzed locally for propaganda and bias.
          </p>
        </div>
      </div>

      <!-- Suggested Feeds -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">⚡ SUGGESTED FEEDS</h2>
          <span class="badge badge-outline">${SUGGESTED_FEEDS.length} feeds</span>
        </div>
        <div class="card-body">
          <div class="flex flex-wrap gap-2" id="suggested-feeds">
            ${SUGGESTED_FEEDS.map(f => `
              <button class="suggested-feed-btn" data-url="${escapeHtml(f.url)}" data-name="${escapeHtml(f.name)}"
                style="padding:6px 12px; background:var(--bg-glass); border:1px solid var(--border-primary);
                  color:var(--text-secondary); font-size:var(--text-xs); cursor:pointer;
                  font-family:var(--font-mono); transition:all var(--transition-fast);">
                <span style="color:var(--text-tertiary)">[${f.category}]</span> ${escapeHtml(f.name)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Subscribed Feeds -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📋 YOUR FEEDS</h2>
          <div class="flex gap-2">
            <button id="rss-refresh-all" class="btn btn-secondary" style="font-size:var(--text-xs)">↻ Refresh All</button>
            <span class="badge badge-outline" id="feed-count">${monitor.feeds.length} subscribed</span>
          </div>
        </div>
        <div class="card-body" id="subscribed-feeds">
          ${renderSubscribedFeeds(monitor)}
        </div>
      </div>

      <!-- Feed Content & Analysis -->
      <div id="rss-feed-content"></div>
    </div>
  `;

  // === Event Handlers ===
  
  // Add feed
  container.querySelector('#rss-add-btn').addEventListener('click', () => addFeed(monitor, container));
  container.querySelector('#rss-url-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addFeed(monitor, container);
  });

  // Suggested feed buttons
  container.querySelectorAll('.suggested-feed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const added = monitor.addFeed(btn.dataset.url, btn.dataset.name);
      if (added) {
        btn.style.opacity = '0.3';
        btn.style.pointerEvents = 'none';
        btn.textContent = '✓ Added';
        refreshUI(monitor, container);
      }
    });
    // Hover effect
    btn.addEventListener('mouseenter', () => { btn.style.borderColor = 'var(--border-hover)'; btn.style.color = 'var(--text-primary)'; });
    btn.addEventListener('mouseleave', () => { btn.style.borderColor = 'var(--border-primary)'; btn.style.color = 'var(--text-secondary)'; });
  });

  // Refresh all
  container.querySelector('#rss-refresh-all').addEventListener('click', async () => {
    const btn = container.querySelector('#rss-refresh-all');
    btn.textContent = '⏳ Loading...';
    btn.disabled = true;
    
    try {
      const feeds = await monitor.refreshAll();
      renderFeedContent(feeds, container);
    } catch (err) {
      console.error('[ClearView RSS]', err);
    }
    
    btn.textContent = '↻ Refresh All';
    btn.disabled = false;
    refreshUI(monitor, container);
  });
}

function addFeed(monitor, container) {
  const input = container.querySelector('#rss-url-input');
  const url = input.value.trim();
  if (!url) return;
  
  if (!url.startsWith('http')) {
    input.style.borderColor = '#ff0040';
    setTimeout(() => input.style.borderColor = '', 1500);
    return;
  }
  
  monitor.addFeed(url);
  input.value = '';
  refreshUI(monitor, container);
}

function refreshUI(monitor, container) {
  container.querySelector('#subscribed-feeds').innerHTML = renderSubscribedFeeds(monitor);
  container.querySelector('#feed-count').textContent = `${monitor.feeds.length} subscribed`;
  
  // Re-bind remove buttons
  container.querySelectorAll('.rss-remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      monitor.removeFeed(btn.dataset.url);
      refreshUI(monitor, container);
    });
  });

  // Bind individual fetch buttons
  container.querySelectorAll('.rss-fetch-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.textContent = '⏳';
      btn.disabled = true;
      try {
        const feed = await monitor.refreshFeed(btn.dataset.url);
        if (feed) renderFeedContent([feed], container);
      } catch (err) {
        console.error('[ClearView RSS]', err);
      }
      btn.textContent = '→';
      btn.disabled = false;
      refreshUI(monitor, container);
    });
  });
}

function renderSubscribedFeeds(monitor) {
  if (monitor.feeds.length === 0) {
    return '<p class="text-tertiary" style="text-align:center;padding:24px;">No feeds subscribed yet. Add a feed URL above or pick from suggestions.</p>';
  }
  
  return monitor.feeds.map(f => `
    <div class="flex gap-3" style="align-items:center; padding:8px 0; border-bottom:1px solid var(--border-primary);">
      <div style="flex:1;min-width:0;">
        <div class="font-bold text-sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(f.name)}</div>
        <div class="text-tertiary" style="font-size:var(--text-xs);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(f.url)}</div>
      </div>
      <div class="text-tertiary" style="font-size:var(--text-xs);white-space:nowrap;">
        ${f.lastChecked ? timeAgo(f.lastChecked) : 'Never checked'}
      </div>
      <button class="rss-fetch-btn btn btn-secondary" data-url="${escapeHtml(f.url)}" 
        style="padding:4px 10px;font-size:var(--text-xs);">→</button>
      <button class="rss-remove-btn" data-url="${escapeHtml(f.url)}" 
        style="padding:4px 8px;background:none;border:1px solid rgba(255,0,64,0.2);color:#ff0040;cursor:pointer;font-size:10px;font-family:var(--font-mono);">✕</button>
    </div>
  `).join('');
}

function renderFeedContent(feeds, container) {
  const contentEl = container.querySelector('#rss-feed-content');
  
  const allItems = [];
  for (const feed of feeds) {
    if (feed.error) continue;
    for (const item of (feed.items || []).slice(0, 20)) {
      // Analyze each item
      const text = (item.title || '') + ' ' + (item.description || '');
      const propaganda = detectPropaganda(text);
      const bias = scoreBias(text);
      
      allItems.push({
        ...item,
        feedTitle: feed.title,
        propaganda,
        bias,
        riskScore: Math.round((propaganda.overallScore * 0.6 + bias.overallBias * 0.4)),
      });
    }
  }
  
  // Sort by risk score descending
  allItems.sort((a, b) => b.riskScore - a.riskScore);
  
  contentEl.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">🔍 FEED ANALYSIS</h2>
        <span class="badge badge-outline">${allItems.length} articles</span>
      </div>
      <div class="card-body" style="max-height:600px;overflow-y:auto;">
        ${allItems.length === 0 ? '<p class="text-tertiary" style="text-align:center;padding:24px;">No articles loaded. Click a feed\'s → button or Refresh All.</p>' : ''}
        ${allItems.map(item => {
          const riskColor = item.riskScore >= 60 ? '#ff0040' : item.riskScore >= 30 ? '#ccff00' : '#00ff41';
          const riskLabel = item.riskScore >= 60 ? 'HIGH RISK' : item.riskScore >= 30 ? 'CAUTION' : 'CLEAN';
          
          return `
            <div style="padding:12px 0;border-bottom:1px solid var(--border-primary);">
              <div class="flex gap-3" style="align-items:flex-start;">
                <div style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;
                  background:rgba(0,0,0,0.5);border:1px solid ${riskColor}30;flex-shrink:0;font-size:16px;font-weight:800;
                  color:${riskColor};font-family:var(--font-mono);">
                  ${item.riskScore}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener"
                      class="font-bold" style="font-size:var(--text-sm);">
                      ${escapeHtml(item.title || 'Untitled')}
                    </a>
                    <span style="font-size:9px;padding:2px 6px;border:1px solid ${riskColor}40;color:${riskColor};
                      font-family:var(--font-mono);letter-spacing:0.1em;">${riskLabel}</span>
                  </div>
                  <div class="text-tertiary" style="font-size:var(--text-xs);margin-top:2px;">
                    ${escapeHtml(item.feedTitle || '')} · ${timeAgo(item.timestamp)}
                    ${item.propaganda.detected ? ` · <span style="color:#ff0040">${item.propaganda.techniques.length} propaganda techniques</span>` : ''}
                    ${item.bias.overallBias > 40 ? ` · <span style="color:#ccff00">Bias: ${item.bias.label}</span>` : ''}
                  </div>
                  ${item.description ? `<p class="text-secondary" style="font-size:var(--text-xs);margin-top:4px;line-height:1.4;
                    display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                    ${escapeHtml(item.description.slice(0, 200))}
                  </p>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
