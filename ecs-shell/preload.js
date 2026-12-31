'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') {
    return () => {};
  }
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld('shell', {
  isElectron: true,
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
    close: () => ipcRenderer.invoke('window:close'),
    onStateChanged: (cb) => subscribe('window:state-changed', cb),
  },
  onCommand: (cb) => subscribe('ui:command', cb),
  downloads: {
    onUpdate: (cb) => subscribe('download:update', cb),
    pause: (id) => ipcRenderer.invoke('download:pause', id),
    resume: (id) => ipcRenderer.invoke('download:resume', id),
    cancel: (id) => ipcRenderer.invoke('download:cancel', id),
    open: (id) => ipcRenderer.invoke('download:open', id),
    showInFolder: (id) => ipcRenderer.invoke('download:show-in-folder', id),
  },
  permissions: {
    get: (origin) => ipcRenderer.invoke('permissions:get', origin),
    set: (origin, permission, state) =>
      ipcRenderer.invoke('permissions:set', { origin, permission, state }),
  },
  updater: {
    getState: () => ipcRenderer.invoke('update:get-state'),
    check: () => ipcRenderer.invoke('update:check'),
    download: () => ipcRenderer.invoke('update:download'),
    install: () => ipcRenderer.invoke('update:install'),
    setAutoCheck: (enabled) => ipcRenderer.invoke('update:set-auto-check', Boolean(enabled)),
    onStateChanged: (cb) => subscribe('update:state', cb),
  },
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
});
