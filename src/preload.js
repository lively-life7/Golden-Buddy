const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddy', {
  dragStart: () => ipcRenderer.send('drag-start'),
  dragMove: (dx, dy) => ipcRenderer.send('drag-move', dx, dy),
  dragEnd: () => ipcRenderer.send('drag-end'),
  setIgnore: (ignore) => ipcRenderer.send('set-ignore', ignore),
  onEvent: (cb) => ipcRenderer.on('buddy-event', (_e, ev) => cb(ev)),
  onCursor: (cb) => ipcRenderer.on('cursor', (_e, pos) => cb(pos)),
});
