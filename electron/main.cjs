const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage } = require("electron");
const fs = require("fs");
const path = require("path");
const { autoUpdater } = require("electron-updater");
const { SecurePosStorage } = require("./storage.cjs");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;
let storage = null;
let backupInterval = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: "Al Rashid Auto Spare Parts",
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: true,
    backgroundColor: "#121212",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    (process.argv.includes("--dev") ? "http://localhost:8080" : null);
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  storage = new SecurePosStorage({
    userDataDir: app.getPath("userData"),
    documentsDir: app.getPath("documents"),
    safeStorage,
  });

  // On first launch on a fresh PC, seed the store with initial inventory if present
  if (!storage.readStore()) {
    const seedPath = path.join(__dirname, "initial-seed.alrashid");
    if (fs.existsSync(seedPath)) {
      try {
        storage.importPortableBackup(seedPath);
      } catch (err) {
        console.error("Failed to import initial seed:", err);
      }
    }
  }

  // Create startup snapshot of existing data
  storage.createRollingBackup("startup");

  // Periodic rolling backup every 15 minutes when data changed
  backupInterval = setInterval(() => {
    if (storage && storage.dirtySinceBackup) {
      storage.createRollingBackup("periodic");
    }
  }, 15 * 60 * 1000);

  ipcMain.handle("pos:readStore", () => {
    return storage.readStore();
  });

  ipcMain.handle("pos:writeStore", (_event, value) => {
    return storage.writeStore(value);
  });

  ipcMain.handle("pos:getStorageInfo", () => {
    return storage.getStorageInfo();
  });

  ipcMain.handle("pos:openBackupFolder", async () => {
    const info = storage.getStorageInfo();
    await shell.openPath(info.backupDir);
  });

  ipcMain.handle("pos:exportBackup", async () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: "Export Al Rashid Auto Spare Parts Backup",
      defaultPath: path.join(
        app.getPath("documents"),
        `al-rashid-pos-backup-${stamp}.alrashid`,
      ),
      filters: [
        { name: "Al Rashid POS Backup", extensions: ["alrashid", "json"] },
      ],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    try {
      const saved = storage.exportPortableBackup(filePath);
      return { ok: true, path: saved };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });

  ipcMain.handle("pos:importBackup", async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: "Restore Al Rashid Auto Spare Parts Backup",
      properties: ["openFile"],
      filters: [
        { name: "Al Rashid POS Backup", extensions: ["alrashid", "json"] },
      ],
    });
    if (canceled || !filePaths || filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    try {
      const data = storage.importPortableBackup(filePaths[0]);
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });

  ipcMain.handle("pos:saveFile", async (_event, { defaultFilename, content, filters }) => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: "Export Inventory",
      defaultPath: path.join(app.getPath("documents"), defaultFilename),
      filters: filters || [{ name: "All Files", extensions: ["*"] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    try {
      fs.writeFileSync(filePath, content, "utf8");
      return { ok: true, path: filePath };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });

  createWindow();

  // ---- Auto-Updater (packaged builds only; completely silent when offline) ----
  const sendUpdateStatus = (payload) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("pos:updateStatus", payload);
    }
  };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    sendUpdateStatus({ status: "checking" });
  });
  autoUpdater.on("update-available", (info) => {
    sendUpdateStatus({ status: "available", version: info?.version });
  });
  autoUpdater.on("update-not-available", () => {
    sendUpdateStatus({ status: "up-to-date" });
  });
  autoUpdater.on("download-progress", (progress) => {
    sendUpdateStatus({
      status: "downloading",
      percent: Math.round(progress?.percent || 0),
    });
  });
  autoUpdater.on("update-downloaded", (info) => {
    if (storage) {
      storage.createRollingBackup("pre-update");
      storage.ensureDailyBackup();
    }
    sendUpdateStatus({ status: "downloaded", version: info?.version });
  });
  autoUpdater.on("error", (err) => {
    const raw = err?.message || "";
    let friendly = "Unable to check for updates. Please check your internet connection.";
    if (/404|Cannot find latest\.yml/i.test(raw)) {
      friendly = "Update metadata (latest.yml) not found on GitHub release.";
    } else if (/ENOTFOUND|ECONNREFUSED|ERR_INTERNET_DISCONNECTED|net::/i.test(raw)) {
      friendly = "You appear to be offline. Connect to the internet to check for updates.";
    } else if (raw) {
      friendly = raw.split("\n")[0].slice(0, 140);
    }
    sendUpdateStatus({
      status: "error",
      message: friendly,
    });
  });

  ipcMain.handle("pos:getAppVersion", () => app.getVersion());

  ipcMain.handle("pos:checkForUpdates", async () => {
    if (!app.isPackaged) {
      return { ok: false, error: "Updates are only available in the installed desktop app." };
    }
    try {
      await autoUpdater.checkForUpdates();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Failed to check for updates" };
    }
  });

  ipcMain.handle("pos:installUpdate", () => {
    if (storage) {
      storage.createRollingBackup("pre-update");
      storage.ensureDailyBackup();
    }
    autoUpdater.quitAndInstall();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();

  // ---- Auto-Updater (packaged builds only; completely silent when offline) ----
  const sendUpdateStatus = (payload) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("pos:updateStatus", payload);
    }
  };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    sendUpdateStatus({ status: "checking" });
  });
  autoUpdater.on("update-available", (info) => {
    sendUpdateStatus({ status: "available", version: info?.version });
  });
  autoUpdater.on("update-not-available", () => {
    sendUpdateStatus({ status: "up-to-date" });
  });
  autoUpdater.on("download-progress", (progress) => {
    sendUpdateStatus({
      status: "downloading",
      percent: Math.round(progress?.percent || 0),
    });
  });
  autoUpdater.on("update-downloaded", (info) => {
    if (storage) {
      storage.createRollingBackup("pre-update");
      storage.ensureDailyBackup();
    }
    sendUpdateStatus({ status: "downloaded", version: info?.version });
  });
  autoUpdater.on("error", (err) => {
    const raw = err?.message || "";
    let friendly = "Unable to check for updates. Please check your internet connection.";
    if (/404|Cannot find latest\.yml/i.test(raw)) {
      friendly = "Update metadata (latest.yml) not found on GitHub release.";
    } else if (/ENOTFOUND|ECONNREFUSED|ERR_INTERNET_DISCONNECTED|net::/i.test(raw)) {
      friendly = "You appear to be offline. Connect to the internet to check for updates.";
    } else if (raw) {
      friendly = raw.split("\n")[0].slice(0, 140);
    }
    sendUpdateStatus({
      status: "error",
      message: friendly,
    });
  });

  ipcMain.handle("pos:getAppVersion", () => app.getVersion());

  ipcMain.handle("pos:checkForUpdates", async () => {
    if (!app.isPackaged) {
      return { ok: false, error: "Updates are only available in the installed desktop app." };
    }
    try {
      await autoUpdater.checkForUpdates();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Failed to check for updates" };
    }
  });

  ipcMain.handle("pos:installUpdate", () => {
    if (storage) {
      storage.createRollingBackup("pre-update");
      storage.ensureDailyBackup();
    }
    autoUpdater.quitAndInstall();
  });
    }
  });
});

app.on("before-quit", () => {
  if (backupInterval) {
    clearInterval(backupInterval);
    backupInterval = null;
  }
  if (storage && storage.dirtySinceBackup) {
    storage.createRollingBackup("quit");
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
