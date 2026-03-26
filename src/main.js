// ClearView — Main Entry Point

import { initRouter, registerRoute, setOnNavigate } from './router.js';
import { loadState, getState } from './store.js';
import { renderNavigation, updateActiveNav, getPageInfo } from './components/Navigation.js';
import { renderDashboard, cleanupDashboard } from './pages/Dashboard.js';
import { renderAnalyzer } from './pages/FeedAnalyzer.js';
import { renderSourceInspector } from './pages/SourceInspector.js';
import { renderBiasRadar, cleanupBiasRadar } from './pages/BiasRadar.js';
import { renderEchoChamber, cleanupEchoChamber } from './pages/EchoChamber.js';
import { renderSettings } from './pages/Settings.js';
import { renderRSSMonitor } from './pages/RSSMonitor.js';
import { renderLiveScanner, cleanupLiveScanner } from './pages/LiveScanner.js';
import { isAIAvailable } from './engines/AIAnalyzer.js';

// Cleanup registry
const cleanupFns = {
  dashboard: cleanupDashboard,
  bias: cleanupBiasRadar,
  echo: cleanupEchoChamber,
  scanner: cleanupLiveScanner,
};

let currentPage = null;

function cleanupCurrentPage() {
  if (currentPage && cleanupFns[currentPage]) {
    cleanupFns[currentPage]();
  }
}

function renderPage(route) {
  cleanupCurrentPage();
  currentPage = route;
  
  // Update page title
  const info = getPageInfo(route);
  document.getElementById('page-title').textContent = info.title;
  document.getElementById('page-subtitle').textContent = info.subtitle;
  document.title = `${info.title} — ClearView`;
  
  // Update nav
  updateActiveNav(route);
  
  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('open');
  
  // Render page
  const container = document.getElementById('page-content');
  container.innerHTML = '';
  
  switch (route) {
    case 'dashboard': renderDashboard(); break;
    case 'analyzer': renderAnalyzer(); break;
    case 'sources': renderSourceInspector(); break;
    case 'bias': renderBiasRadar(); break;
    case 'echo': renderEchoChamber(); break;
    case 'scanner': renderLiveScanner(container); break;
    case 'rss': renderRSSMonitor(container); break;
    case 'settings': renderSettings(); break;
    default: renderDashboard(); break;
  }
}

// Update privacy indicator based on AI status
async function updatePrivacyIndicator() {
  const indicator = document.getElementById('privacy-indicator');
  if (!indicator) return;
  
  const aiAvailable = await isAIAvailable();
  if (aiAvailable) {
    indicator.classList.add('ai-mode');
    indicator.querySelector('span').textContent = 'AI Available';
    indicator.title = 'AI integration is active. Content is only sent when you trigger AI analysis.';
  } else {
    indicator.classList.remove('ai-mode');
    indicator.querySelector('span').textContent = 'Local Mode';
    indicator.title = 'All data stays on your device. No external calls.';
  }
}

// Initialize
function init() {
  // Load saved state
  loadState();
  
  // Render navigation
  renderNavigation();
  
  // Register routes
  registerRoute('dashboard', () => renderPage('dashboard'));
  registerRoute('analyzer', () => renderPage('analyzer'));
  registerRoute('sources', () => renderPage('sources'));
  registerRoute('bias', () => renderPage('bias'));
  registerRoute('echo', () => renderPage('echo'));
  registerRoute('scanner', () => renderPage('scanner'));
  registerRoute('rss', () => renderPage('rss'));
  registerRoute('settings', () => renderPage('settings'));
  
  setOnNavigate((route) => {
    updateActiveNav(route);
  });
  
  // Mobile sidebar toggle
  const sidebarToggle = document.getElementById('sidebar-toggle');
  sidebarToggle?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.toggle('open');
  });
  
  // Close sidebar on outside click (mobile)
  document.getElementById('main-content')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.remove('open');
  });
  
  // Start router
  initRouter();
  
  // Update privacy indicator
  updatePrivacyIndicator();
}

// Start the app
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
