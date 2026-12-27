const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const STORE_FILENAME = "store.dat";
const STORE_BACKUP_FILENAME = "store.dat.bak";
const KEY_FILENAME = "master.key";
const MAX_ROLLING_BACKUPS = 30;
const MAX_DAILY_BACKUPS = 30;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sha256(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

/**
 * Atomic write: write to .tmp, fsync to physical disk, then rename over target.
 * Prevents half-written / corrupted files on power loss or crash.
 */
function atomicWriteFileSync(targetPath, contentBuffer) {
  const tmpPath = `${targetPath}.tmp`;
  const fd = fs.openSync(tmpPath, "w");
  try {
    fs.writeFileSync(fd, contentBuffer);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmpPath, targetPath);
}

class SecurePosStorage {
  constructor({ userDataDir, documentsDir, safeStorage }) {
    this.dataDir = path.join(userDataDir, "pos-data");
    this.rollingBackupDir = path.join(this.dataDir, "backups");
    this.dailyBackupDir = path.join(documentsDir, "Al Rashid Auto Spare Parts Backups");
    this.storePath = path.join(this.dataDir, STORE_FILENAME);
    this.storeBakPath = path.join(this.dataDir, STORE_BACKUP_FILENAME);
    this.keyPath = path.join(this.dataDir, KEY_FILENAME);
    this.safeStorage = safeStorage;
    this.lastSavedAt = null;
    this.dirtySinceBackup = false;

    ensureDir(this.dataDir);
    ensureDir(this.rollingBackupDir);
    ensureDir(this.dailyBackupDir);
  }

  isEncryptionAvailable() {
    try {
      return Boolean(this.safeStorage && this.safeStorage.isEncryptionAvailable());
    } catch {
      return false;
    }
  }

  /**
   * Loads or creates a 256-bit AES key protected by OS-level safeStorage (Windows DPAPI).
   */
  getOrCreateMasterKey() {
    if (!this.isEncryptionAvailable()) {
      return null;
    }

    if (fs.existsSync(this.keyPath)) {
      const encryptedKey = fs.readFileSync(this.keyPath);
      const hexKey = this.safeStorage.decryptString(encryptedKey);
      return Buffer.from(hexKey, "hex");
    }

    const rawKey = crypto.randomBytes(32);
    const encryptedKey = this.safeStorage.encryptString(rawKey.toString("hex"));
    atomicWriteFileSync(this.keyPath, encryptedKey);
    return rawKey;
  }

  sealPayload(rawJsonString) {
    const checksum = sha256(rawJsonString);
    const savedAt = new Date().toISOString();
    const key = this.getOrCreateMasterKey();

    if (key) {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([
        cipher.update(rawJsonString, "utf8"),
        cipher.final(),
      ]);
      const tag = cipher.getAuthTag();

      return {
        format: "alrashid-pos-storage",
        version: 1,
        savedAt,
        checksum,
        encrypted: true,
        iv: iv.toString("base64"),
        tag: tag.toString("base64"),
        data: encrypted.toString("base64"),
      };
    }

    return {
      format: "alrashid-pos-storage",
      version: 1,
      savedAt,
      checksum,
      encrypted: false,
      data: rawJsonString,
    };
  }

  unsealEnvelope(envelope) {
    if (!envelope || envelope.format !== "alrashid-pos-storage") {
      throw new Error("Invalid storage envelope format");
    }

    let rawJsonString;
    if (envelope.encrypted) {
      const key = this.getOrCreateMasterKey();
      if (!key) {
        throw new Error("Encryption key unavailable for encrypted store");
      }
      const iv = Buffer.from(envelope.iv, "base64");
      const tag = Buffer.from(envelope.tag, "base64");
      const ciphertext = Buffer.from(envelope.data, "base64");
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(tag);
      rawJsonString = Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
      ]).toString("utf8");
    } else {
      rawJsonString = envelope.data;
    }

    if (sha256(rawJsonString) !== envelope.checksum) {
      throw new Error("Checksum verification failed");
    }

    // Validate JSON parses cleanly
    JSON.parse(rawJsonString);
    return { rawJsonString, savedAt: envelope.savedAt || null };
  }

  tryReadEnvelopeFile(filePath) {
    if (!fs.existsSync(filePath)) return null;
    try {
      const content = fs.readFileSync(filePath, "utf8");
      const envelope = JSON.parse(content);
      return this.unsealEnvelope(envelope);
    } catch {
      return null;
    }
  }

  readStore() {
    // 1. Primary store
    const primary = this.tryReadEnvelopeFile(this.storePath);
    if (primary) {
      this.lastSavedAt = primary.savedAt;
      return primary.rawJsonString;
    }

    // 2. Immediate .bak fallback
    const bak = this.tryReadEnvelopeFile(this.storeBakPath);
    if (bak) {
      this.lastSavedAt = bak.savedAt;
      atomicWriteFileSync(this.storePath, fs.readFileSync(this.storeBakPath));
      return bak.rawJsonString;
    }

    // 3. Rolling backups newest-first
    if (fs.existsSync(this.rollingBackupDir)) {
      const files = fs
        .readdirSync(this.rollingBackupDir)
        .filter((f) => f.endsWith(".dat"))
        .sort()
        .reverse();

      for (const file of files) {
        const candidatePath = path.join(this.rollingBackupDir, file);
        const recovered = this.tryReadEnvelopeFile(candidatePath);
        if (recovered) {
          this.lastSavedAt = recovered.savedAt;
          atomicWriteFileSync(this.storePath, fs.readFileSync(candidatePath));
          return recovered.rawJsonString;
        }
      }
    }

    return null;
  }

  writeStore(rawJsonString) {
    // Validate JSON before touching disk
    JSON.parse(rawJsonString);

    const envelope = this.sealPayload(rawJsonString);
    const buffer = Buffer.from(JSON.stringify(envelope), "utf8");

    // Preserve previous valid store as .bak before replacing
    if (fs.existsSync(this.storePath)) {
      const existing = this.tryReadEnvelopeFile(this.storePath);
      if (existing) {
        atomicWriteFileSync(this.storeBakPath, fs.readFileSync(this.storePath));
      }
    }

    atomicWriteFileSync(this.storePath, buffer);
    this.lastSavedAt = envelope.savedAt;
    this.dirtySinceBackup = true;
    this.ensureDailyBackup();
    return true;
  }

  createRollingBackup(reason = "auto") {
    if (!fs.existsSync(this.storePath)) return null;
    const valid = this.tryReadEnvelopeFile(this.storePath);
    if (!valid) return null;

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupName = `backup-${stamp}-${reason}.dat`;
    const backupPath = path.join(this.rollingBackupDir, backupName);
    atomicWriteFileSync(backupPath, fs.readFileSync(this.storePath));
    this.dirtySinceBackup = false;

    this.pruneOldFiles(this.rollingBackupDir, ".dat", MAX_ROLLING_BACKUPS);
    return backupPath;
  }

  ensureDailyBackup() {
    if (!fs.existsSync(this.storePath)) return;
    const today = new Date().toISOString().slice(0, 10);
    const dailyPath = path.join(
      this.dailyBackupDir,
      `al-rashid-pos-${today}.alrashid`,
    );
    if (!fs.existsSync(dailyPath)) {
      const valid = this.tryReadEnvelopeFile(this.storePath);
      if (valid) {
        const portable = {
          format: "alrashid-pos-backup",
          version: 1,
          appName: "Al Rashid Auto Spare Parts",
          exportedAt: new Date().toISOString(),
          checksum: sha256(valid.rawJsonString),
          data: JSON.parse(valid.rawJsonString),
        };
        atomicWriteFileSync(
          dailyPath,
          Buffer.from(JSON.stringify(portable, null, 2), "utf8"),
        );
        this.pruneOldFiles(this.dailyBackupDir, ".alrashid", MAX_DAILY_BACKUPS);
      }
    }
  }

  pruneOldFiles(dirPath, ext, maxCount) {
    const files = fs
      .readdirSync(dirPath)
      .filter((f) => f.endsWith(ext))
      .sort();
    while (files.length > maxCount) {
      const oldest = files.shift();
      try {
        fs.unlinkSync(path.join(dirPath, oldest));
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  exportPortableBackup(targetFilePath) {
    const rawJsonString = this.readStore();
    if (!rawJsonString) {
      throw new Error("No saved POS data found to export yet.");
    }
    const portable = {
      format: "alrashid-pos-backup",
      version: 1,
      appName: "Al Rashid Auto Spare Parts",
      exportedAt: new Date().toISOString(),
      checksum: sha256(rawJsonString),
      data: JSON.parse(rawJsonString),
    };
    atomicWriteFileSync(
      targetFilePath,
      Buffer.from(JSON.stringify(portable, null, 2), "utf8"),
    );
    return targetFilePath;
  }

  importPortableBackup(sourceFilePath) {
    const content = fs.readFileSync(sourceFilePath, "utf8");
    const parsed = JSON.parse(content);

    let rawJsonString;
    if (parsed && parsed.format === "alrashid-pos-backup" && parsed.data) {
      rawJsonString = JSON.stringify(parsed.data);
      if (parsed.checksum && sha256(rawJsonString) !== parsed.checksum) {
        throw new Error("Backup file checksum mismatch — file may be corrupted.");
      }
    } else if (parsed && parsed.state) {
      rawJsonString = JSON.stringify(parsed);
    } else {
      throw new Error("Unrecognized backup file format.");
    }

    // Safety snapshot before overwriting current data
    this.createRollingBackup("pre-restore");
    this.writeStore(rawJsonString);
    return rawJsonString;
  }

  getStorageInfo() {
    let rollingCount = 0;
    let dailyCount = 0;
    try {
      rollingCount = fs
        .readdirSync(this.rollingBackupDir)
        .filter((f) => f.endsWith(".dat")).length;
    } catch {
      rollingCount = 0;
    }
    try {
      dailyCount = fs
        .readdirSync(this.dailyBackupDir)
        .filter((f) => f.endsWith(".alrashid")).length;
    } catch {
      dailyCount = 0;
    }

    return {
      encrypted: this.isEncryptionAvailable(),
      dataDir: this.dataDir,
      backupDir: this.dailyBackupDir,
      backupCount: rollingCount + dailyCount,
      lastSavedAt: this.lastSavedAt,
    };
  }
}

module.exports = { SecurePosStorage };
