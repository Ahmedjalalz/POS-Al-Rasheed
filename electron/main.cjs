const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage } = require("electron");
const fs = require("fs");
const path = require("path");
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

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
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
