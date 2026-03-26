// ClearView — Privacy-first local state management
// All data stays on the user's device. API keys are encrypted.

const STORE_KEY = 'clearview_data';
const CRYPTO_KEY_NAME = 'clearview_crypto';

let state = {
  analyses: [],
  settings: {
    aiEnabled: false,
    aiProvider: 'gemini',
    sensitivityLevel: 'balanced', // conservative, balanced, aggressive
    platforms: ['twitter', 'facebook', 'instagram', 'tiktok', 'reddit', 'youtube'],
    theme: 'dark',
  },
  feedHealth: {
    score: null,
    lastUpdated: null,
    propagandaCount: 0,
    biasAlerts: 0,
    suspiciousSources: 0,
  },
  sourceCache: {},
};

// Load state from localStorage
export function loadState() {
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };
    }
  } catch (e) {
    console.warn('ClearView: Could not load saved state', e);
  }
  return state;
}

// Save state to localStorage
export function saveState() {
  try {
    const toSave = { ...state };
    // Never save API key in plain state
    delete toSave._apiKey;
    localStorage.setItem(STORE_KEY, JSON.stringify(toSave));
  } catch (e) {
    console.warn('ClearView: Could not save state', e);
  }
}

export function getState() {
  return state;
}

export function updateState(path, value) {
  const keys = path.split('.');
  let obj = state;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!obj[keys[i]]) obj[keys[i]] = {};
    obj = obj[keys[i]];
  }
  obj[keys[keys.length - 1]] = value;
  saveState();
  return state;
}

// Add a new analysis result
export function addAnalysis(analysis) {
  state.analyses.unshift({
    ...analysis,
    id: crypto.randomUUID(),
    timestamp: Date.now(),
  });
  
  // Keep only last 100
  if (state.analyses.length > 100) {
    state.analyses = state.analyses.slice(0, 100);
  }
  
  // Update feed health
  recalculateFeedHealth();
  saveState();
  return state.analyses[0];
}

export function getAnalyses() {
  return state.analyses;
}

export function getAnalysis(id) {
  return state.analyses.find(a => a.id === id);
}

export function clearAnalyses() {
  state.analyses = [];
  state.feedHealth = {
    score: null,
    lastUpdated: null,
    propagandaCount: 0,
    biasAlerts: 0,
    suspiciousSources: 0,
  };
  saveState();
}

function recalculateFeedHealth() {
  const recent = state.analyses.slice(0, 20);
  if (recent.length === 0) {
    state.feedHealth.score = null;
    return;
  }
  
  let totalScore = 0;
  let propagandaCount = 0;
  let biasAlerts = 0;
  let suspiciousSources = 0;
  
  recent.forEach(a => {
    // Each analysis has a healthScore from 0-100
    if (a.healthScore !== undefined) {
      totalScore += a.healthScore;
    }
    if (a.propaganda && a.propaganda.detected) propagandaCount++;
    if (a.bias && a.bias.level === 'high') biasAlerts++;
    if (a.source && a.source.credibility < 40) suspiciousSources++;
  });
  
  state.feedHealth = {
    score: Math.round(totalScore / recent.length),
    lastUpdated: Date.now(),
    propagandaCount,
    biasAlerts,
    suspiciousSources,
    totalAnalyzed: state.analyses.length,
  };
}

// === API Key Encryption ===
// Uses Web Crypto API to encrypt the API key before storing

async function getCryptoKey() {
  try {
    const stored = localStorage.getItem(CRYPTO_KEY_NAME);
    if (stored) {
      const keyData = JSON.parse(stored);
      return await crypto.subtle.importKey(
        'jwk', keyData, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']
      );
    }
    
    // Generate new key
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']
    );
    const exported = await crypto.subtle.exportKey('jwk', key);
    localStorage.setItem(CRYPTO_KEY_NAME, JSON.stringify(exported));
    return key;
  } catch (e) {
    console.warn('ClearView: Web Crypto not available, using obfuscation fallback');
    return null;
  }
}

export async function saveApiKey(apiKey) {
  const key = await getCryptoKey();
  if (key) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(apiKey);
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv }, key, encoded
    );
    localStorage.setItem('clearview_api_enc', JSON.stringify({
      iv: Array.from(iv),
      data: Array.from(new Uint8Array(encrypted)),
    }));
  } else {
    // Fallback: basic obfuscation (not secure, but better than plaintext)
    localStorage.setItem('clearview_api_enc', btoa(apiKey));
  }
  updateState('settings.aiEnabled', true);
}

export async function getApiKey() {
  const key = await getCryptoKey();
  const stored = localStorage.getItem('clearview_api_enc');
  if (!stored) return null;
  
  try {
    if (key) {
      const { iv, data } = JSON.parse(stored);
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(iv) },
        key,
        new Uint8Array(data)
      );
      return new TextDecoder().decode(decrypted);
    } else {
      return atob(stored);
    }
  } catch (e) {
    console.warn('ClearView: Could not decrypt API key');
    return null;
  }
}

export async function removeApiKey() {
  localStorage.removeItem('clearview_api_enc');
  updateState('settings.aiEnabled', false);
}

// === Data Management ===
export function exportAllData() {
  const data = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    state: { ...state },
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clearview-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importData(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    if (data.version && data.state) {
      state = { ...state, ...data.state };
      saveState();
      return true;
    }
  } catch (e) {
    console.warn('ClearView: Invalid import data');
  }
  return false;
}

export function nuclearDelete() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(CRYPTO_KEY_NAME);
  localStorage.removeItem('clearview_api_enc');
  state = {
    analyses: [],
    settings: {
      aiEnabled: false,
      aiProvider: 'gemini',
      sensitivityLevel: 'balanced',
      platforms: ['twitter', 'facebook', 'instagram', 'tiktok', 'reddit', 'youtube'],
      theme: 'dark',
    },
    feedHealth: {
      score: null,
      lastUpdated: null,
      propagandaCount: 0,
      biasAlerts: 0,
      suspiciousSources: 0,
    },
    sourceCache: {},
  };
}
