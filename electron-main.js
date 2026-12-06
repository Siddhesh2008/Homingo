const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const http = require('http');
const { fork } = require('child_process');

let mainWindow = null;
let serverProcess = null;

const PORT = process.env.PORT || 5000;

function startBackendServer() {
  const serverPath = path.join(__dirname, 'server', 'dist', 'index.js');
  serverProcess = fork(serverPath, [], {
    env: { ...process.env, PORT: PORT.toString() },
    stdio: 'ignore'
  });

  serverProcess.on('error', (err) => {
    console.error('Failed to start backend server:', err);
  });
}

function waitForServer(callback) {
  let attempts = 0;
  const maxAttempts = 30;

  const interval = setInterval(() => {
    attempts++;
    const req = http.get(`http://localhost:${PORT}/api/health`, (res) => {
      if (res.statusCode === 200) {
        clearInterval(interval);
        callback(true);
      }
    });

    req.on('error', () => {
      if (attempts >= maxAttempts) {
        clearInterval(interval);
        callback(false);
      }
    });

    req.end();
  }, 300);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    title: 'C3 — A Tutor for Every Learner',
    autoHideMenuBar: true,
    backgroundColor: '#090d16',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.loadURL(`http://localhost:${PORT}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startBackendServer();

  waitForServer((success) => {
    if (success) {
      createWindow();
    } else {
      dialog.showErrorBox(
        'Server Error',
        'Could not start C3 Tutor internal backend server. Please check port 5000 availability.'
      );
      app.quit();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    try {
      serverProcess.kill();
    } catch (e) {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (serverProcess) {
    try {
      serverProcess.kill();
    } catch (e) {}
  }
});
