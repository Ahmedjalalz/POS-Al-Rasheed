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
  getAppVersion: () => ipcRenderer.invoke("pos:getAppVersion"),
  checkForUpdates: () => ipcRenderer.invoke("pos:checkForUpdates"),
  installUpdate: () => ipcRenderer.invoke("pos:installUpdate"),
  onUpdateStatus: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("pos:updateStatus", handler);
    return () => ipcRenderer.removeListener("pos:updateStatus", handler);
  },
});
