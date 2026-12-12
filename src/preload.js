const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddy', {
  setIgnore: (ignore) => ipcRenderer.send('set-ignore', ignore),
  onEvent: (cb) => ipcRenderer.on('buddy-event', (_e, ev) => cb(ev)),
  onCursor: (cb) => ipcRenderer.on('cursor', (_e, pos) => cb(pos)),
});
