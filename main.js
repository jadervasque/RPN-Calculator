const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const CONFIG_PATH = path.join(app.getPath('userData'), 'window-state.json');

const loadWindowState = () => {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
    }
  } catch (e) {
    console.warn('Falha ao carregar estado da janela', e);
  }
  return { width: 980, height: 720, x: undefined, y: undefined, isMaximized: false, alwaysOnTop: false };
};

const saveWindowState = (win) => {
  if (!win) return;
  const bounds = win.getBounds();
  const state = {
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    isMaximized: win.isMaximized(),
    alwaysOnTop: win.isAlwaysOnTop()
  };
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(state));
  } catch (e) {
    console.warn('Falha ao salvar estado da janela', e);
  }
};

let mainWindow;

const createWindow = () => {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 480,
    minHeight: 400,
    backgroundColor: '#0f1014',
    title: 'RPN Calculator',
    icon: path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    alwaysOnTop: state.alwaysOnTop || false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  });

  if (state.isMaximized) {
    mainWindow.maximize();
  }

  mainWindow.loadFile('index.html');

  // Salvar estado ao fechar
  mainWindow.on('close', () => {
    saveWindowState(mainWindow);
  });

  // Enviar estado inicial de alwaysOnTop para o renderer
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.send('always-on-top-changed', mainWindow.isAlwaysOnTop());
  });
};

// IPC para toggle always-on-top
ipcMain.handle('toggle-always-on-top', () => {
  if (!mainWindow) return false;
  const newState = !mainWindow.isAlwaysOnTop();
  mainWindow.setAlwaysOnTop(newState);
  return newState;
});

ipcMain.handle('get-always-on-top', () => {
  return mainWindow ? mainWindow.isAlwaysOnTop() : false;
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
