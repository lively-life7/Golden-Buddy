const {
  app, BrowserWindow, screen, Tray, Menu, nativeImage, powerMonitor, ipcMain,
} = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const W = 200;
const H = 200;
const MARGIN = 4;

let win = null;
let tray = null;
let hidden = false;

// Only one dog at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// ---------- settings ----------
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadSettings() {
  try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { return {}; }
}
function saveSettings(s) {
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2));
}

// ---------- start at login ----------
const linuxAutostartFile = path.join(os.homedir(), '.config', 'autostart', 'golden-buddy.desktop');

function setStartAtLogin(on) {
  if (process.platform === 'linux') {
    if (on) {
      const exec = process.env.APPIMAGE || process.execPath;
      fs.mkdirSync(path.dirname(linuxAutostartFile), { recursive: true });
      fs.writeFileSync(linuxAutostartFile, [
        '[Desktop Entry]', 'Type=Application', 'Name=Golden Buddy',
        `Exec="${exec}"`, 'X-GNOME-Autostart-enabled=true', '',
      ].join('\n'));
    } else if (fs.existsSync(linuxAutostartFile)) {
      fs.unlinkSync(linuxAutostartFile);
    }
  } else {
    app.setLoginItemSettings({ openAtLogin: on, openAsHidden: true });
  }
}
function getStartAtLogin() {
  if (process.platform === 'linux') return fs.existsSync(linuxAutostartFile);
  return app.getLoginItemSettings().openAtLogin;
}

// ---------- window ----------
function placeInCorner() {
  if (!win) return;
  const { workArea } = screen.getPrimaryDisplay();
  win.setBounds({
    x: Math.round(workArea.x + workArea.width - W - MARGIN),
    y: Math.round(workArea.y + workArea.height - H),
    width: W,
    height: H,
  });
}

function send(event) {
  if (win && !win.isDestroyed()) win.webContents.send('buddy-event', event);
}

function createWindow() {
  win = new BrowserWindow({
    width: W,
    height: H,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  // Clicks pass through the transparent parts; the renderer turns this off over the dog.
  win.setIgnoreMouseEvents(true, { forward: true });
  placeInCorner();
  win.loadFile(path.join(__dirname, 'index.html'));

  // Linux can't forward mouse moves to an ignored window, so poll the cursor instead.
  if (process.platform === 'linux') {
    setInterval(() => {
      if (!win || win.isDestroyed() || hidden) return;
      const p = screen.getCursorScreenPoint();
      const b = win.getBounds();
      const inside = p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;
      win.webContents.send('cursor', inside ? { x: p.x - b.x, y: p.y - b.y } : null);
    }, 80);
  }
}

ipcMain.on('set-ignore', (_e, ignore) => {
  if (win && !win.isDestroyed()) win.setIgnoreMouseEvents(!!ignore, { forward: true });
});

// ---------- tray ----------
function buildTray() {
  let icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'tray.png'));
  icon = icon.resize({ width: process.platform === 'darwin' ? 18 : 22 });
  tray = new Tray(icon);
  tray.setToolTip('Golden Buddy');
  refreshTrayMenu();
}

function refreshTrayMenu() {
  const menu = Menu.buildFromTemplate([
    { label: 'Pet the doggo', click: () => send('pet') },
    { label: 'Feed', click: () => send('feed') },
    { label: 'Give water', click: () => send('water') },
    { label: 'Play ball', click: () => send('ball') },
    { label: 'Do a spin!', click: () => send('spin') },
    { label: 'Nap time', click: () => send('sleep') },
    { type: 'separator' },
    {
      label: hidden ? 'Show buddy' : 'Hide buddy',
      click: () => {
        hidden = !hidden;
        if (hidden) win.hide(); else { win.showInactive(); send('hello'); }
        refreshTrayMenu();
      },
    },
    {
      label: 'Start when I log in',
      type: 'checkbox',
      checked: getStartAtLogin(),
      click: (item) => setStartAtLogin(item.checked),
    },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

// ---------- lifecycle ----------
app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock) app.dock.hide();

  // First launch: turn on start-at-login so the dog greets you every time.
  const settings = loadSettings();
  if (!settings.initialized) {
    if (app.isPackaged) setStartAtLogin(true);
    saveSettings({ ...settings, initialized: true });
  }

  createWindow();
  buildTray();

  screen.on('display-metrics-changed', placeInCorner);
  screen.on('display-added', placeInCorner);
  screen.on('display-removed', placeInCorner);

  // Lid closed / laptop asleep → dog runs off. Lid opened → dog comes back.
  powerMonitor.on('suspend', () => send('away-now'));
  powerMonitor.on('lock-screen', () => send('bye'));
  powerMonitor.on('resume', () => { placeInCorner(); send('hello'); });
  powerMonitor.on('unlock-screen', () => { placeInCorner(); send('hello'); });
});

app.on('window-all-closed', (e) => e.preventDefault());
