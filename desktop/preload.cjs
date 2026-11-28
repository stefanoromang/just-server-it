const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('serverIt', {
  invoke: (method, payload) => ipcRenderer.invoke('server-it', method, payload),
  onTransfers: callback => { const listener = (_, data) => callback(data); ipcRenderer.on('transfers', listener); return () => ipcRenderer.removeListener('transfers', listener); },
  onMounts: callback => { const listener = (_, data) => callback(data); ipcRenderer.on('mounts', listener); return () => ipcRenderer.removeListener('mounts', listener); },
  pathForFile: file => webUtils.getPathForFile(file)
});
