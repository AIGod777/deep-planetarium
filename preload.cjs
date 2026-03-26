// ClearView — Preload bridge for main BrowserWindow
// Exposes safe APIs to the renderer for resolving Electron-specific paths
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clearviewAPI', {
  /** Get the absolute file:// path to scanner-preload.js */
  getPreloadPath: () => ipcRenderer.invoke('get-preload-path'),
  /** Get the text content of scanner-preload.js */
  getScannerScript: () => ipcRenderer.invoke('get-scanner-script'),
});
