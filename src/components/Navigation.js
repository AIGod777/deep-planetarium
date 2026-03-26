// ClearView — Navigation Component

import { navigate, getCurrentRoute } from '../router.js';

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>`,
    subtitle: 'Overview',
  },
  {
    id: 'analyzer',
    label: 'Feed Analyzer',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
      <path d="M11 8v6"/><path d="M8 11h6"/>
    </svg>`,
    subtitle: 'Analyze content',
  },
  {
    id: 'sources',
    label: 'Source Inspector',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>`,
    subtitle: 'Check credibility',
  },
  {
    id: 'bias',
    label: 'Bias Radar',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/><path d="M12 2v4"/><path d="M12 18v4"/>
      <path d="M2 12h4"/><path d="M18 12h4"/>
    </svg>`,
    subtitle: 'Political spectrum',
  },
  {
    id: 'echo',
    label: 'Echo Chamber',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M12 1v4"/><path d="M12 19v4"/><path d="M1 12h4"/><path d="M19 12h4"/>
      <path d="m4.2 4.2 2.9 2.9"/><path d="m16.9 16.9 2.9 2.9"/>
      <path d="m19.8 4.2-2.9 2.9"/><path d="m7.1 16.9-2.9 2.9"/>
    </svg>`,
    subtitle: 'Break the bubble',
  },
  {
    id: 'scanner',
    label: 'Live Scanner',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10" opacity="0.3"/><circle cx="12" cy="12" r="6" opacity="0.6"/>
      <circle cx="12" cy="12" r="2"/><path d="M12 2v4"/><path d="M12 18v4"/>
    </svg>`,
    subtitle: 'Scan feeds live',
  },
  {
    id: 'rss',
    label: 'RSS Monitor',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/>
      <circle cx="5" cy="19" r="1"/>
    </svg>`,
    subtitle: 'Feed monitoring',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>`,
    subtitle: 'Privacy & AI',
  },
];

export function renderNavigation() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  
  const current = getCurrentRoute();
  
  nav.innerHTML = NAV_ITEMS.map(item => `
    <div class="nav-item ${item.id === current ? 'active' : ''}" 
         data-route="${item.id}" 
         id="nav-${item.id}"
         role="button" 
         tabindex="0"
         aria-label="${item.label}">
      <span class="nav-icon">${item.icon}</span>
      <span class="nav-label">${item.label}</span>
    </div>
  `).join('');
  
  // Add click handlers
  nav.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', () => {
      const route = el.dataset.route;
      navigate(route);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        navigate(el.dataset.route);
      }
    });
  });
}

export function updateActiveNav(route) {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.route === route);
  });
}

export function getPageInfo(route) {
  const info = {
    dashboard: { title: 'Dashboard', subtitle: 'Protect Your Digital Space' },
    analyzer: { title: 'Feed Analyzer', subtitle: 'Detect propaganda and manipulation' },
    sources: { title: 'Source Inspector', subtitle: 'Check credibility and transparency' },
    bias: { title: 'Bias Radar', subtitle: 'Political spectrum analysis' },
    echo: { title: 'Echo Chamber', subtitle: 'Break your filter bubble' },
    scanner: { title: 'Live Scanner', subtitle: 'Real-time social media propaganda detection' },
    rss: { title: 'RSS Monitor', subtitle: 'Monitor news feeds for propaganda and bias' },
    settings: { title: 'Settings', subtitle: 'Privacy, AI integration & data management' },
  };
  return info[route] || { title: 'ClearView', subtitle: '' };
}
