const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAPI", {
  isDesktop: true,
  readStore: () => ipcRenderer.invoke("pos:readStore"),
  writeStore: (value) => ipcRenderer.invoke("pos:writeStore", value),
  exportBackup: () => ipcRenderer.invoke("pos:exportBackup"),
  importBackup: () => ipcRenderer.invoke("pos:importBackup"),
  getStorageInfo: () => ipcRenderer.invoke("pos:getStorageInfo"),
  openBackupFolder: () => ipcRenderer.invoke("pos:openBackupFolder"),
  saveFile: (opts) => ipcRenderer.invoke("pos:saveFile", opts),
});
