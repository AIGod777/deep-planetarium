// ClearView — Electron Main Process
const { app, BrowserWindow, Menu, shell, protocol, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// Handle creating/removing shortcuts on Windows when installing/uninstalling
try { if (require('electron-squirrel-startup')) app.quit(); } catch {}

let mainWindow;

// Resolve scanner-preload.js path — works in both dev and packaged app
function getScannerPreloadPath() {
  return path.join(__dirname, 'src', 'utils', 'scanner-preload.js');
}

// Register IPC handlers for scanner-preload access
function setupIPC() {
  ipcMain.handle('get-preload-path', () => {
    return getScannerPreloadPath();
  });

  ipcMain.handle('get-scanner-script', () => {
    const filePath = getScannerPreloadPath();
    try {
      return fs.readFileSync(filePath, 'utf-8');
    } catch (err) {
      console.error('Failed to read scanner-preload.js:', err.message);
      return '';
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#000000',
    icon: path.join(__dirname, 'extension/icons/icon.svg'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    titleBarStyle: 'hiddenInset', // macOS vibrancy
    frame: process.platform !== 'darwin',
  });

  // In development, load from Vite dev server
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the built files
    mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));
  }

  // Open external links in the default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Build application menu
function createMenu() {
  const template = [
    {
      label: 'ClearView',
      submenu: [
        { label: 'About ClearView', role: 'about' },
        { type: 'separator' },
        { label: 'Preferences...', accelerator: 'CmdOrCtrl+,', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#settings"');
        }},
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Dashboard', accelerator: 'CmdOrCtrl+1', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#dashboard"');
        }},
        { label: 'Feed Analyzer', accelerator: 'CmdOrCtrl+2', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#analyzer"');
        }},
        { label: 'Source Inspector', accelerator: 'CmdOrCtrl+3', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#sources"');
        }},
        { label: 'Bias Radar', accelerator: 'CmdOrCtrl+4', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#bias"');
        }},
        { label: 'RSS Monitor', accelerator: 'CmdOrCtrl+5', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#rss"');
        }},
        { label: 'Live Scanner', accelerator: 'CmdOrCtrl+6', click: () => {
          mainWindow?.webContents.executeJavaScript('window.location.hash = "#live"');
        }},
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { role: 'close' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  setupIPC();
  createWindow();
  createMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
