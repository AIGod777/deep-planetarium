// ClearView Extension — Background Service Worker

// Default settings
const DEFAULT_SETTINGS = {
  enabled: true,
  showOverlays: true,
  sensitivity: 'balanced',
  highlightPropaganda: true,
  showBiasIndicator: true,
  showSourceBadge: true,
  minScoreToFlag: 30,
};

// Initialize extension settings
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get('clearview_settings');
  if (!existing.clearview_settings) {
    await chrome.storage.local.set({ clearview_settings: DEFAULT_SETTINGS });
  }
  console.log('[ClearView] Extension installed — feed protection active');
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.local.get('clearview_settings', (result) => {
      sendResponse(result.clearview_settings || DEFAULT_SETTINGS);
    });
    return true; // async
  }
  
  if (message.type === 'UPDATE_SETTINGS') {
    chrome.storage.local.set({ clearview_settings: message.settings }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.type === 'GET_STATS') {
    chrome.storage.local.get('clearview_stats', (result) => {
      sendResponse(result.clearview_stats || { analyzed: 0, flagged: 0, blocked: 0 });
    });
    return true;
  }
  
  if (message.type === 'INCREMENT_STATS') {
    chrome.storage.local.get('clearview_stats', (result) => {
      const stats = result.clearview_stats || { analyzed: 0, flagged: 0, blocked: 0 };
      if (message.stat === 'analyzed') stats.analyzed++;
      if (message.stat === 'flagged') stats.flagged++;
      if (message.stat === 'blocked') stats.blocked++;
      chrome.storage.local.set({ clearview_stats: stats });
      sendResponse(stats);
    });
    return true;
  }
});
