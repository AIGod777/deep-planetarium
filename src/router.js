// ClearView — Client-side hash router

const routes = {};
let currentRoute = null;
let onNavigate = null;

export function registerRoute(path, handler) {
  routes[path] = handler;
}

export function navigate(path) {
  if (path === currentRoute) return;
  window.location.hash = path;
}

export function getCurrentRoute() {
  return currentRoute || 'dashboard';
}

export function setOnNavigate(callback) {
  onNavigate = callback;
}

function handleHashChange() {
  const hash = window.location.hash.slice(1) || 'dashboard';
  currentRoute = hash;
  
  if (routes[hash]) {
    routes[hash]();
  }
  
  if (onNavigate) {
    onNavigate(hash);
  }
}

export function initRouter() {
  window.addEventListener('hashchange', handleHashChange);
  // Initial route
  handleHashChange();
}
