const { app, BrowserWindow, shell } = require('electron');
const path  = require('path');
const http  = require('http');
const fs    = require('fs');
const { spawn } = require('child_process');

// ─── Constants ───────────────────────────────────────────────────────────────
const PORT       = 5000;
const SERVER_URL = `http://localhost:${PORT}`;

// ─── Path resolution ─────────────────────────────────────────────────────────
// When packaged by electron-builder, extraResources are placed at:
//   <install>/resources/app/server/dist/index.js
//   <install>/resources/app/client/dist/index.html
// When running in dev (electron .):
//   <project root>/server/dist/index.js

function getAppRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app');
  }
  // dev mode — __dirname is <project>/electron/, so go up one level
  return path.resolve(__dirname, '..');
}

// Find node binary: bundled first (from extraResources), then system PATH
function getNodeBin() {
  const bundled = path.join(process.resourcesPath || '', 'node', 'node.exe');
  if (fs.existsSync(bundled)) return bundled;
  // Common Windows system paths
  const system = 'C:\\Program Files\\nodejs\\node.exe';
  if (fs.existsSync(system)) return system;
  return 'node'; // fall back to PATH
}

// ─── State ───────────────────────────────────────────────────────────────────
let mainWindow = null;
let splashWin  = null;
let serverProc = null;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function checkServer() {
  return new Promise((resolve) => {
    const req = http.get(`${SERVER_URL}/api/health`, { timeout: 1500 }, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

// ─── Splash screen ───────────────────────────────────────────────────────────
function showSplash() {
  splashWin = new BrowserWindow({
    width: 420,
    height: 280,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: { contextIsolation: true }
  });

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{
  font-family:-apple-system,'Segoe UI',sans-serif;
  background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 50%,#9333ea 100%);
  border-radius:20px;width:420px;height:280px;
  display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:14px;
  color:#fff;overflow:hidden;
  -webkit-app-region:drag;
}
.icon{font-size:60px;line-height:1}
.brand{font-size:28px;font-weight:800;letter-spacing:-0.5px}
.tagline{font-size:12px;opacity:.75;letter-spacing:.5px;text-transform:uppercase}
.bar{width:200px;height:4px;background:rgba(255,255,255,.25);border-radius:2px;overflow:hidden;margin-top:6px}
.fill{height:100%;background:#fff;border-radius:2px;animation:load 2.5s ease-in-out forwards}
@keyframes load{0%{width:0}60%{width:70%}100%{width:95%}}
</style>
</head>
<body>
  <div class="icon">🎓</div>
  <div class="brand">C3 Tutor</div>
  <div class="tagline">A Tutor for Every Learner</div>
  <div class="bar"><div class="fill"></div></div>
</body>
</html>`;

  splashWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
}

function closeSplash() {
  if (splashWin && !splashWin.isDestroyed()) {
    splashWin.destroy();
    splashWin = null;
  }
}

// ─── Main window ─────────────────────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'C3 Tutor',
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    backgroundColor: '#f8fafc',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow.loadURL(SERVER_URL);

  mainWindow.once('ready-to-show', () => {
    closeSplash();
    mainWindow.show();
    mainWindow.focus();
  });

  // After 15 s force-show regardless (safety net)
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      closeSplash();
      mainWindow.show();
    }
  }, 15000);

  // Keep external URLs in OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(`http://localhost:${PORT}`)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ─── Backend ─────────────────────────────────────────────────────────────────
async function startBackend() {
  // Already running? Great.
  if (await checkServer()) {
    console.log('[C3] Backend already running.');
    return true;
  }

  const root     = getAppRoot();
  const serverJs = path.join(root, 'server', 'dist', 'index.js');

  if (!fs.existsSync(serverJs)) {
    console.error('[C3] Cannot find server at:', serverJs);
    return false;
  }

  const nodeBin = getNodeBin();
  console.log('[C3] Starting backend:', nodeBin, serverJs);

  const dataDir = path.join(app.getPath('userData'), 'C3Tutor');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  const env = { ...process.env, NODE_ENV: 'production', PORT: String(PORT), C3_DATA_DIR: dataDir };

  serverProc = spawn(nodeBin, [serverJs], {
    cwd: root,
    env,
    stdio: 'ignore',
    windowsHide: true,
    detached: false
  });

  serverProc.on('error', e => console.error('[C3] spawn error:', e.message));

  // Give Node.js a head start before polling
  await sleep(2000);

  for (let i = 0; i < 65; i++) {
    if (await checkServer()) {
      console.log('[C3] Backend ready after', (i * 300 + 2000), 'ms');
      return true;
    }
    if (serverProc.exitCode !== null) {
      console.error('[C3] Node exited early. Code:', serverProc.exitCode);
      return false;
    }
    await sleep(300);
  }

  console.warn('[C3] Backend did not respond in time — opening anyway.');
  return false;
}

function stopBackend() {
  if (serverProc && !serverProc.killed) {
    try { serverProc.kill(); } catch (_) {}
    serverProc = null;
  }
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  showSplash();
  await startBackend();
  createMainWindow();
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', stopBackend);

app.on('activate', () => {
  if (!mainWindow) createMainWindow();
});
