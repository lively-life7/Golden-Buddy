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
// The dog always "lives" on top of the taskbar. If you dragged it somewhere,
// it comes back up at the same horizontal spot; otherwise the bottom-right corner.
function sitOnTaskbar() {
  if (!win) return;
  const saved = loadSettings().x;
  const display = saved != null
    ? screen.getDisplayNearestPoint({ x: saved + W / 2, y: 0 })
    : screen.getPrimaryDisplay();
  const wa = display.workArea;
  let x = saved != null ? saved : wa.x + wa.width - W - MARGIN;
  x = Math.max(wa.x - 40, Math.min(x, wa.x + wa.width - W + 20));
  win.setBounds({ x: Math.round(x), y: Math.round(wa.y + wa.height - H), width: W, height: H });
}

function keepOnScreen() {
  if (!win) return;
  const b = win.getBounds();
  const wa = screen.getDisplayNearestPoint({ x: b.x + W / 2, y: b.y + H / 2 }).workArea;
  const x = Math.max(wa.x - 40, Math.min(b.x, wa.x + wa.width - W + 20));
  const y = Math.max(wa.y - 90, Math.min(b.y, wa.y + wa.height - H));
  if (x !== b.x || y !== b.y) win.setPosition(Math.round(x), Math.round(y));
}

// ---------- dragging ----------
let dragFrom = null;
ipcMain.on('drag-start', () => { if (win) dragFrom = win.getBounds(); });
ipcMain.on('drag-move', (_e, dx, dy) => {
  if (!win || !dragFrom) return;
  const nx = dragFrom.x + dx, ny = dragFrom.y + dy;
  const wa = screen.getDisplayNearestPoint({ x: nx + W / 2, y: ny + H / 2 }).workArea;
  const x = Math.max(wa.x - 40, Math.min(nx, wa.x + wa.width - W + 20));
  const y = Math.max(wa.y - 90, Math.min(ny, wa.y + wa.height - H));
  win.setPosition(Math.round(x), Math.round(y));
});
ipcMain.on('drag-end', () => {
  dragFrom = null;
  if (!win) return;
  saveSettings({ ...loadSettings(), x: win.getBounds().x });
});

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
  sitOnTaskbar();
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
      label: 'Back to the corner',
      click: () => {
        const st = loadSettings(); delete st.x; saveSettings(st);
        sitOnTaskbar(); send('hello');
      },
    },
    {
      label: hidden ? 'Show buddy' : 'Hide buddy',
      click: () => {
        hidden = !hidden;
        if (hidden) win.hide(); else { sitOnTaskbar(); win.showInactive(); send('hello'); }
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

  screen.on('display-metrics-changed', keepOnScreen);
  screen.on('display-added', keepOnScreen);
  screen.on('display-removed', sitOnTaskbar);

  // Lid closed / laptop asleep → dog runs off. Lid opened → dog comes back.
  powerMonitor.on('suspend', () => send('away-now'));
  powerMonitor.on('lock-screen', () => send('bye'));
  // Lid opened / unlocked → back down onto the taskbar, then rise up out of it.
  powerMonitor.on('resume', () => { sitOnTaskbar(); send('hello'); });
  powerMonitor.on('unlock-screen', () => { sitOnTaskbar(); send('hello'); });
});

app.on('window-all-closed', (e) => e.preventDefault());
