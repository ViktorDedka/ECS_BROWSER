'use strict';

const fs = require('fs');
const path = require('path');
const {
  app,
  BrowserWindow,
  Menu,
  ipcMain,
  session,
  shell,
} = require('electron');

const WEBVIEW_PARTITION = 'persist:ecs';
const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:']);
const ALLOWED_WEBVIEW_PROTOCOLS = new Set(['http:', 'https:', 'about:']);
const ALLOWED_PERMISSIONS = new Set(['camera', 'microphone', 'notifications']);
const ALLOWED_PERMISSION_STATES = new Set(['ask', 'allow', 'block']);

const ELECTRON_PERMISSION_MAP = {
  media: 'media',
  notifications: 'notifications',
};

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 60 * 1000; // 5 hours
const INITIAL_UPDATE_CHECK_DELAY_MS = 12 * 1000;

let mainWindow = null;
const downloadRecords = new Map(); // id -> { item, meta }
let downloadSeq = 1;
let permissionsStore = {}; // origin -> { camera, microphone, notifications }
let autoUpdaterInstance = null;
let updateCheckTimer = null;
let initialUpdateCheckTimer = null;
let updaterPrefs = { autoCheck: true, lastCheckedAt: null };
let updateState = {
  supported: false,
  status: 'unavailable', // idle | checking | available | downloading | downloaded | up-to-date | error | unavailable
  currentVersion: '',
  availableVersion: null,
  releaseDate: null,
  releaseNotes: null,
  progress: 0,
  transferredBytes: 0,
  totalBytes: 0,
  bytesPerSecond: 0,
  lastCheckedAt: null,
  autoCheck: true,
  error: null,
};

function getPermissionsFilePath() {
  return path.join(app.getPath('userData'), 'ecs-permissions.json');
}

function loadPermissionsStore() {
  try {
    const filePath = getPermissionsFilePath();
    if (!fs.existsSync(filePath)) return {};
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePermissionsStore() {
  try {
    const filePath = getPermissionsFilePath();
    fs.writeFileSync(filePath, JSON.stringify(permissionsStore, null, 2), 'utf8');
  } catch {
    // Ignore write failures
  }
}

function getUpdaterPrefsFilePath() {
  return path.join(app.getPath('userData'), 'ecs-updater.json');
}

function loadUpdaterPrefs() {
  try {
    const filePath = getUpdaterPrefsFilePath();
    if (!fs.existsSync(filePath)) {
      return { autoCheck: true, lastCheckedAt: null };
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      autoCheck: typeof parsed?.autoCheck === 'boolean' ? parsed.autoCheck : true,
      lastCheckedAt:
        typeof parsed?.lastCheckedAt === 'number' && Number.isFinite(parsed.lastCheckedAt)
          ? parsed.lastCheckedAt
          : null,
    };
  } catch {
    return { autoCheck: true, lastCheckedAt: null };
  }
}

function saveUpdaterPrefs() {
  try {
    fs.writeFileSync(getUpdaterPrefsFilePath(), JSON.stringify(updaterPrefs, null, 2), 'utf8');
  } catch {
    // Ignore write failures
  }
}

function normalizeReleaseNotes(raw) {
  if (typeof raw === 'string') {
    return raw.replace(/<[^>]+>/g, '').trim().slice(0, 2000) || null;
  }
  if (Array.isArray(raw)) {
    const joined = raw
      .map((entry) => {
        if (typeof entry === 'string') return entry;
        if (entry && typeof entry.note === 'string') return entry.note;
        return '';
      })
      .filter(Boolean)
      .join('\n\n')
      .replace(/<[^>]+>/g, '')
      .trim();
    return joined.slice(0, 2000) || null;
  }
  return null;
}

function setUpdateState(patch) {
  updateState = { ...updateState, ...patch };
  sendToRenderer('update:state', updateState);
}

function clearUpdateTimers() {
  if (initialUpdateCheckTimer) {
    clearTimeout(initialUpdateCheckTimer);
    initialUpdateCheckTimer = null;
  }
  if (updateCheckTimer) {
    clearInterval(updateCheckTimer);
    updateCheckTimer = null;
  }
}

function runAutoUpdateCheck() {
  if (!autoUpdaterInstance || !updateState.supported) return;
  if (updateState.status === 'checking' || updateState.status === 'downloading') return;
  autoUpdaterInstance.checkForUpdates().catch((err) => {
    setUpdateState({
      status: 'error',
      error: err && typeof err.message === 'string' ? err.message : 'Update check failed',
    });
  });
}

function scheduleUpdateChecks() {
  clearUpdateTimers();
  if (!autoUpdaterInstance || !updateState.supported || !updaterPrefs.autoCheck) {
    return;
  }
  const now = Date.now();
  const elapsed = updaterPrefs.lastCheckedAt ? now - updaterPrefs.lastCheckedAt : Infinity;
  if (elapsed >= UPDATE_CHECK_INTERVAL_MS) {
    initialUpdateCheckTimer = setTimeout(() => {
      initialUpdateCheckTimer = null;
      runAutoUpdateCheck();
    }, INITIAL_UPDATE_CHECK_DELAY_MS);
  }
  updateCheckTimer = setInterval(() => {
    runAutoUpdateCheck();
  }, UPDATE_CHECK_INTERVAL_MS);
}

function initAutoUpdater() {
  updaterPrefs = loadUpdaterPrefs();
  const currentVersion = app.getVersion();

  if (!app.isPackaged) {
    updateState = {
      ...updateState,
      supported: false,
      status: 'unavailable',
      currentVersion,
      lastCheckedAt: updaterPrefs.lastCheckedAt,
      autoCheck: updaterPrefs.autoCheck,
    };
    return;
  }

  let autoUpdater = null;
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch {
    updateState = {
      ...updateState,
      supported: false,
      status: 'unavailable',
      currentVersion,
      lastCheckedAt: updaterPrefs.lastCheckedAt,
      autoCheck: updaterPrefs.autoCheck,
    };
    return;
  }

  autoUpdaterInstance = autoUpdater;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  updateState = {
    ...updateState,
    supported: true,
    status: 'idle',
    currentVersion,
    lastCheckedAt: updaterPrefs.lastCheckedAt,
    autoCheck: updaterPrefs.autoCheck,
    error: null,
  };

  autoUpdater.on('checking-for-update', () => {
    setUpdateState({ status: 'checking', error: null });
  });

  autoUpdater.on('update-available', (info) => {
    const now = Date.now();
    updaterPrefs.lastCheckedAt = now;
    saveUpdaterPrefs();
    setUpdateState({
      status: 'available',
      availableVersion: info && info.version ? String(info.version) : null,
      releaseDate: info && info.releaseDate ? String(info.releaseDate) : null,
      releaseNotes: normalizeReleaseNotes(info ? info.releaseNotes : null),
      progress: 0,
      transferredBytes: 0,
      totalBytes: 0,
      bytesPerSecond: 0,
      lastCheckedAt: now,
      error: null,
    });
  });

  autoUpdater.on('update-not-available', () => {
    const now = Date.now();
    updaterPrefs.lastCheckedAt = now;
    saveUpdaterPrefs();
    setUpdateState({
      status: 'up-to-date',
      availableVersion: null,
      releaseDate: null,
      releaseNotes: null,
      progress: 0,
      transferredBytes: 0,
      totalBytes: 0,
      bytesPerSecond: 0,
      lastCheckedAt: now,
      error: null,
    });
  });

  autoUpdater.on('download-progress', (progressObj) => {
    const percent =
      progressObj && Number.isFinite(progressObj.percent)
        ? Math.max(0, Math.min(100, Math.round(progressObj.percent)))
        : 0;
    setUpdateState({
      status: 'downloading',
      progress: percent,
      transferredBytes: Number(progressObj?.transferred) || 0,
      totalBytes: Number(progressObj?.total) || 0,
      bytesPerSecond: Number(progressObj?.bytesPerSecond) || 0,
      error: null,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    setUpdateState({
      status: 'downloaded',
      availableVersion:
        (info && info.version ? String(info.version) : null) || updateState.availableVersion,
      progress: 100,
      bytesPerSecond: 0,
      error: null,
    });
  });

  autoUpdater.on('error', (err) => {
    setUpdateState({
      status: 'error',
      bytesPerSecond: 0,
      error: err && typeof err.message === 'string' ? err.message : 'Update error',
    });
  });

  scheduleUpdateChecks();
}

function normalizeOriginKey(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return 'default';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

function getOriginPermissions(rawOrigin) {
  const key = normalizeOriginKey(rawOrigin);
  const stored = permissionsStore[key];
  return {
    camera: ALLOWED_PERMISSION_STATES.has(stored?.camera) ? stored.camera : 'ask',
    microphone: ALLOWED_PERMISSION_STATES.has(stored?.microphone) ? stored.microphone : 'ask',
    notifications: ALLOWED_PERMISSION_STATES.has(stored?.notifications) ? stored.notifications : 'ask',
  };
}

function isSafeUrl(rawUrl, allowedProtocols) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  if (rawUrl === 'about:blank') return allowedProtocols.has('about:');
  try {
    const parsed = new URL(rawUrl);
    return allowedProtocols.has(parsed.protocol);
  } catch {
    return false;
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function formatDownloadTime(ts) {
  const date = new Date(ts);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function sendToRenderer(channel, payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send(channel, payload);
}

function sendUiCommand(command, payload) {
  sendToRenderer('ui:command', payload === undefined ? { command } : { command, payload });
}

function handleShortcutInput(event, input) {
  if (input.type !== 'keyDown') return;
  const mod = input.control || input.meta;
  const key = String(input.key || '').toLowerCase();

  if (mod && !input.alt && !input.shift) {
    if (key === 'l') {
      event.preventDefault();
      sendUiCommand('focus-address');
    } else if (key === 't') {
      event.preventDefault();
      sendUiCommand('new-tab');
    } else if (key === 'w') {
      event.preventDefault();
      sendUiCommand('close-tab');
    } else if (key === 'r') {
      event.preventDefault();
      sendUiCommand('reload');
    } else if (key === 'f') {
      event.preventDefault();
      sendUiCommand('find-in-page');
    } else if (key === 'k') {
      event.preventDefault();
      sendUiCommand('command-palette');
    } else if (key === 'd') {
      event.preventDefault();
      sendUiCommand('bookmark');
    } else if (key === '=' || key === '+') {
      event.preventDefault();
      sendUiCommand('zoom-in');
    } else if (key === '-' || key === '_') {
      event.preventDefault();
      sendUiCommand('zoom-out');
    } else if (key === '0') {
      event.preventDefault();
      sendUiCommand('zoom-reset');
    }
    return;
  }

  if (mod && !input.alt && input.shift && (key === '+' || key === '=')) {
    event.preventDefault();
    sendUiCommand('zoom-in');
    return;
  }

  if (input.alt && !input.control && !input.meta && !input.shift) {
    if (input.key === 'ArrowLeft') {
      event.preventDefault();
      sendUiCommand('back');
    } else if (input.key === 'ArrowRight') {
      event.preventDefault();
      sendUiCommand('forward');
    }
  }
}

function configureSession() {
  const ses = session.fromPartition(WEBVIEW_PARTITION);
  ses.setDownloadPath(app.getPath('downloads'));

  ses.setPermissionCheckHandler((_webContents, permission, requestingOrigin, details) => {
    const perms = getOriginPermissions(requestingOrigin);
    if (permission === 'notifications') {
      return perms.notifications === 'allow';
    }
    if (permission === 'media') {
      const mediaType = details?.mediaType;
      if (mediaType === 'audio') return perms.microphone === 'allow';
      if (mediaType === 'video') return perms.camera === 'allow';
      return perms.camera === 'allow' && perms.microphone === 'allow';
    }
    return false;
  });

  ses.setPermissionRequestHandler((_webContents, permission, callback, details) => {
    const origin = details?.requestingUrl || '';
    const perms = getOriginPermissions(origin);

    if (permission === ELECTRON_PERMISSION_MAP.notifications) {
      callback(perms.notifications === 'allow');
      return;
    }

    if (permission === ELECTRON_PERMISSION_MAP.media) {
      const mediaTypes = Array.isArray(details?.mediaTypes) ? details.mediaTypes : [];
      if (mediaTypes.length === 0) {
        callback(perms.camera === 'allow' && perms.microphone === 'allow');
        return;
      }
      const allowed = mediaTypes.every((type) => {
        if (type === 'audio') return perms.microphone === 'allow';
        if (type === 'video') return perms.camera === 'allow';
        return false;
      });
      callback(allowed);
      return;
    }

    callback(false);
  });

  ses.on('will-download', (_event, item) => {
    const id = `dl-${Date.now().toString(36)}-${downloadSeq++}`;
    const startUrl = item.getURL() || '';
    let origin = '';
    try {
      origin = new URL(startUrl).hostname.replace(/^www\./, '');
    } catch {
      origin = startUrl || 'unknown';
    }

    const emitUpdate = (overrideStatus) => {
      const receivedBytes = item.getReceivedBytes();
      const totalBytes = item.getTotalBytes();
      const progress =
        totalBytes > 0 ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100)) : 0;

      let status = overrideStatus;
      if (!status) {
        if (item.isPaused()) {
          status = 'paused';
        } else if (item.getState() === 'completed') {
          status = 'completed';
        } else if (item.getState() === 'cancelled') {
          status = 'canceled';
        } else if (item.getState() === 'interrupted') {
          status = item.canResume() ? 'paused' : 'interrupted';
        } else {
          status = 'downloading';
        }
      }

      const sizeLabel =
        totalBytes > 0
          ? `${formatBytes(receivedBytes)} / ${formatBytes(totalBytes)}`
          : formatBytes(receivedBytes);

      const meta = {
        id,
        filename: item.getFilename(),
        origin,
        sizeLabel,
        receivedBytes,
        totalBytes,
        progress: status === 'completed' ? 100 : progress,
        status,
        timestamp: status === 'downloading' ? 'In progress' : formatDownloadTime(Date.now()),
        savePath: item.getSavePath() || '',
        canResume: item.canResume(),
      };

      downloadRecords.set(id, { item, meta });
      sendToRenderer('download:update', meta);
    };

    emitUpdate('downloading');

    item.on('updated', (_e, state) => {
      if (state === 'interrupted') {
        emitUpdate(item.canResume() ? 'paused' : 'interrupted');
      } else if (item.isPaused()) {
        emitUpdate('paused');
      } else {
        emitUpdate('downloading');
      }
    });

    item.once('done', (_e, state) => {
      if (state === 'completed') {
        emitUpdate('completed');
      } else if (state === 'cancelled') {
        emitUpdate('canceled');
      } else {
        emitUpdate('interrupted');
      }
    });
  });
}

function buildApplicationMenu() {
  // Minimal menu without accelerators that collide with renderer shortcuts
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', click: () => sendUiCommand('new-tab') },
        { label: 'Close Tab', click: () => sendUiCommand('close-tab') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'Navigation',
      submenu: [
        { label: 'Back', click: () => sendUiCommand('back') },
        { label: 'Forward', click: () => sendUiCommand('forward') },
        { label: 'Reload', click: () => sendUiCommand('reload') },
        { label: 'Focus Address Bar', click: () => sendUiCommand('focus-address') },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpcHandlers() {
  ipcMain.handle('window:minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.minimize();
    }
  });

  ipcMain.handle('window:toggle-maximize', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    return mainWindow.isMaximized();
  });

  ipcMain.handle('window:is-maximized', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    return mainWindow.isMaximized();
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close();
    }
  });

  ipcMain.handle('app:info', () => ({
    name: app.getName(),
    version: app.getVersion(),
    electron: process.versions.electron || '',
    chrome: process.versions.chrome || '',
    node: process.versions.node || '',
    v8: process.versions.v8 || '',
    platform: process.platform,
    arch: process.arch,
  }));

  ipcMain.handle('app:open-external', async (_event, rawUrl) => {
    if (!isSafeUrl(rawUrl, ALLOWED_EXTERNAL_PROTOCOLS)) return false;
    await shell.openExternal(rawUrl);
    return true;
  });

  ipcMain.handle('download:pause', (_event, id) => {
    if (typeof id !== 'string') return false;
    const rec = downloadRecords.get(id);
    if (!rec || rec.item.isPaused()) return false;
    rec.item.pause();
    return true;
  });

  ipcMain.handle('download:resume', (_event, id) => {
    if (typeof id !== 'string') return false;
    const rec = downloadRecords.get(id);
    if (!rec || !rec.item.canResume()) return false;
    rec.item.resume();
    return true;
  });

  ipcMain.handle('download:cancel', (_event, id) => {
    if (typeof id !== 'string') return false;
    const rec = downloadRecords.get(id);
    if (!rec) return false;
    rec.item.cancel();
    return true;
  });

  ipcMain.handle('download:open', async (_event, id) => {
    if (typeof id !== 'string') return false;
    const rec = downloadRecords.get(id);
    if (!rec || !rec.meta.savePath || !fs.existsSync(rec.meta.savePath)) return false;
    const errMsg = await shell.openPath(rec.meta.savePath);
    return errMsg === '';
  });

  ipcMain.handle('download:show-in-folder', (_event, id) => {
    if (typeof id !== 'string') return false;
    const rec = downloadRecords.get(id);
    if (!rec || !rec.meta.savePath || !fs.existsSync(rec.meta.savePath)) return false;
    shell.showItemInFolder(rec.meta.savePath);
    return true;
  });

  ipcMain.handle('permissions:get', (_event, rawOrigin) => {
    return getOriginPermissions(rawOrigin);
  });

  ipcMain.handle('permissions:set', (_event, payload) => {
    if (!payload || typeof payload !== 'object') return null;
    const { origin, permission, state } = payload;
    if (!ALLOWED_PERMISSIONS.has(permission) || !ALLOWED_PERMISSION_STATES.has(state)) {
      return null;
    }
    const key = normalizeOriginKey(origin);
    const current = getOriginPermissions(origin);
    permissionsStore[key] = { ...current, [permission]: state };
    savePermissionsStore();
    return permissionsStore[key];
  });

  ipcMain.handle('update:get-state', () => updateState);

  ipcMain.handle('update:check', async () => {
    if (!autoUpdaterInstance || !updateState.supported) {
      return updateState;
    }
    if (updateState.status === 'checking' || updateState.status === 'downloading') {
      return updateState;
    }
    try {
      await autoUpdaterInstance.checkForUpdates();
    } catch (err) {
      setUpdateState({
        status: 'error',
        error: err && typeof err.message === 'string' ? err.message : 'Update check failed',
      });
    }
    return updateState;
  });

  ipcMain.handle('update:download', async () => {
    if (!autoUpdaterInstance || !updateState.supported) {
      return false;
    }
    if (updateState.status === 'downloaded' || updateState.status === 'downloading') {
      return true;
    }
    if (updateState.status !== 'available') {
      return false;
    }
    try {
      setUpdateState({ status: 'downloading', progress: 0, error: null });
      await autoUpdaterInstance.downloadUpdate();
      return true;
    } catch (err) {
      setUpdateState({
        status: 'error',
        error: err && typeof err.message === 'string' ? err.message : 'Download failed',
      });
      return false;
    }
  });

  ipcMain.handle('update:install', () => {
    if (!autoUpdaterInstance || !updateState.supported || updateState.status !== 'downloaded') {
      return false;
    }
    clearUpdateTimers();
    autoUpdaterInstance.quitAndInstall(false, true);
    return true;
  });

  ipcMain.handle('update:set-auto-check', (_event, enabled) => {
    const next = Boolean(enabled);
    updaterPrefs.autoCheck = next;
    saveUpdaterPrefs();
    setUpdateState({ autoCheck: next });
    scheduleUpdateChecks();
    return updateState;
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 480,
    frame: false,
    show: false,
    backgroundColor: '#070606',
    title: 'ECS Shell',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
      spellcheck: false,
    },
  });

  mainWindow.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    // Strip preload and enforce locked-down preferences for untrusted web content
    delete webPreferences.preload;
    delete webPreferences.preloadURL;
    webPreferences.nodeIntegration = false;
    webPreferences.nodeIntegrationInSubFrames = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = true;
    webPreferences.partition = WEBVIEW_PARTITION;

    if (params.src && !isSafeUrl(params.src, ALLOWED_WEBVIEW_PROTOCOLS)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeUrl(url, ALLOWED_EXTERNAL_PROTOCOLS)) {
      sendUiCommand('open-url', url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('before-input-event', handleShortcutInput);
  mainWindow.webContents.on('zoom-changed', (event, zoomDirection) => {
    event.preventDefault();
    sendUiCommand(zoomDirection === 'in' ? 'zoom-in' : 'zoom-out');
  });

  mainWindow.on('maximize', () => sendToRenderer('window:state-changed', { isMaximized: true }));
  mainWindow.on('unmaximize', () => sendToRenderer('window:state-changed', { isMaximized: false }));

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  const devUrl = process.env.ECS_DEV_URL;
  if (devUrl && isSafeUrl(devUrl, ALLOWED_EXTERNAL_PROTOCOLS)) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() !== 'webview') return;

  contents.setWindowOpenHandler(({ url }) => {
    if (isSafeUrl(url, ALLOWED_EXTERNAL_PROTOCOLS)) {
      sendUiCommand('open-url', url);
    }
    return { action: 'deny' };
  });

  contents.on('before-input-event', handleShortcutInput);
  contents.on('zoom-changed', (event, zoomDirection) => {
    event.preventDefault();
    sendUiCommand(zoomDirection === 'in' ? 'zoom-in' : 'zoom-out');
  });
});

app.whenReady().then(() => {
  permissionsStore = loadPermissionsStore();
  configureSession();
  buildApplicationMenu();
  registerIpcHandlers();
  createMainWindow();
  initAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  clearUpdateTimers();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
