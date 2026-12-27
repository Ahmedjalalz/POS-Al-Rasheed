import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { SecurePosStorage } = require("../../electron/storage.cjs");

const mockSafeStorage = {
  isEncryptionAvailable: () => true,
  encryptString: (str: string) => Buffer.from(`dpapi:${str}`, "utf8"),
  decryptString: (buf: Buffer) => {
    const text = buf.toString("utf8");
    if (!text.startsWith("dpapi:")) throw new Error("Invalid DPAPI blob");
    return text.slice("dpapi:".length);
  },
};

describe("SecurePosStorage", () => {
  let tmpRoot: string;
  let userDataDir: string;
  let documentsDir: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "alrashid-pos-test-"));
    userDataDir = path.join(tmpRoot, "userData");
    documentsDir = path.join(tmpRoot, "documents");
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.mkdirSync(documentsDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it("encrypts data on disk and reads it back identically", () => {
    const storage = new SecurePosStorage({
      userDataDir,
      documentsDir,
      safeStorage: mockSafeStorage,
    });

    const payload = JSON.stringify({ state: { products: [{ id: "p1", name: "Brake Pad" }], orders: [] }, version: 1 });
    storage.writeStore(payload);

    const diskRaw = fs.readFileSync(path.join(userDataDir, "pos-data", "store.dat"), "utf8");
    expect(diskRaw).not.toContain("Brake Pad");
    expect(JSON.parse(diskRaw).encrypted).toBe(true);

    expect(storage.readStore()).toBe(payload);
  });

  it("recovers automatically from .bak if primary store is corrupted", () => {
    const storage = new SecurePosStorage({
      userDataDir,
      documentsDir,
      safeStorage: mockSafeStorage,
    });

    const v1 = JSON.stringify({ state: { orders: [{ id: "ORD-001" }] }, version: 1 });
    const v2 = JSON.stringify({ state: { orders: [{ id: "ORD-001" }, { id: "ORD-002" }] }, version: 1 });
    storage.writeStore(v1);
    storage.writeStore(v2);

    // Corrupt primary store.dat
    fs.writeFileSync(path.join(userDataDir, "pos-data", "store.dat"), "CORRUPTED_BYTES");

    const recovered = storage.readStore();
    expect(recovered).toBe(v1);
  });

  it("recovers from rolling backups if both primary and .bak are corrupted", () => {
    const storage = new SecurePosStorage({
      userDataDir,
      documentsDir,
      safeStorage: mockSafeStorage,
    });

    const payload = JSON.stringify({ state: { products: [{ id: "p9", name: "Oil Filter" }] }, version: 1 });
    storage.writeStore(payload);
    storage.createRollingBackup("test");

    fs.writeFileSync(path.join(userDataDir, "pos-data", "store.dat"), "BAD");
    fs.writeFileSync(path.join(userDataDir, "pos-data", "store.dat.bak"), "BAD");

    expect(storage.readStore()).toBe(payload);
  });

  it("exports and imports portable backups with checksum verification", () => {
    const storage = new SecurePosStorage({
      userDataDir,
      documentsDir,
      safeStorage: mockSafeStorage,
    });

    const original = JSON.stringify({ state: { products: [{ id: "p1", name: "Spark Plug" }] }, version: 1 });
    storage.writeStore(original);

    const exportPath = path.join(tmpRoot, "usb-backup.alrashid");
    storage.exportPortableBackup(exportPath);

    // Overwrite store with different data
    storage.writeStore(JSON.stringify({ state: { products: [] }, version: 1 }));
    // Restore from exported backup
    const restored = storage.importPortableBackup(exportPath);
    expect(restored).toBe(original);
    expect(storage.readStore()).toBe(original);
  });
});
