// ClearView Extension — Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  // Load stats
  try {
    const stats = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
    document.getElementById('stat-analyzed').textContent = stats.analyzed || 0;
    document.getElementById('stat-flagged').textContent = stats.flagged || 0;
    const rate = stats.analyzed > 0 ? Math.round((stats.flagged / stats.analyzed) * 100) : 0;
    document.getElementById('stat-rate').textContent = rate + '%';
  } catch {}

  // Load settings
  let settings;
  try {
    settings = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  } catch {
    settings = { enabled: true, showOverlays: true, highlightPropaganda: true, sensitivity: 'balanced' };
  }

  // Apply toggle states
  document.getElementById('toggle-enabled').checked = settings.enabled;
  document.getElementById('toggle-overlays').checked = settings.showOverlays;
  document.getElementById('toggle-propaganda').checked = settings.highlightPropaganda;

  // Apply sensitivity
  document.querySelectorAll('.sens-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.level === settings.sensitivity);
  });

  // Toggle handlers
  const saveSettings = async () => {
    settings.enabled = document.getElementById('toggle-enabled').checked;
    settings.showOverlays = document.getElementById('toggle-overlays').checked;
    settings.highlightPropaganda = document.getElementById('toggle-propaganda').checked;
    await chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings });
  };

  document.getElementById('toggle-enabled').addEventListener('change', saveSettings);
  document.getElementById('toggle-overlays').addEventListener('change', saveSettings);
  document.getElementById('toggle-propaganda').addEventListener('change', saveSettings);

  // Sensitivity buttons
  document.querySelectorAll('.sens-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.sens-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      settings.sensitivity = btn.dataset.level;
      settings.minScoreToFlag = btn.dataset.level === 'low' ? 50 : btn.dataset.level === 'high' ? 15 : 30;
      await saveSettings();
    });
  });
});
