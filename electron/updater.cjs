const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFile } = require("child_process");
const { net } = require("electron");

const GITHUB_OWNER = "Ahmedjalalz";
const GITHUB_REPO = "POS-Al-Rasheed";
const MANIFEST_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest/download/app-update.json`;

function compareSemver(a, b) {
  const pa = String(a || "0.0.0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0.0.0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function expandZipWindows(zipPath, destDir) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(destDir, { recursive: true });
    execFile(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force`,
      ],
      { windowsHide: true },
      (err, _stdout, stderr) => {
        if (err) {
          reject(new Error(stderr || err.message));
        } else {
          resolve();
        }
      },
    );
  });
}

class LightweightUpdater {
  constructor({ app, storage, builtInDistDir, sendStatus }) {
    this.app = app;
    this.storage = storage;
    this.builtInDistDir = builtInDistDir;
    this.sendStatus = sendStatus;
    this.updateDir = path.join(app.getPath("userData"), "app-update");
    this.otaDistDir = path.join(this.updateDir, "dist");
    this.versionFile = path.join(this.updateDir, "version.json");
    this.checking = false;
  }

  getBuiltInVersion() {
    return this.app.getVersion();
  }

  getOtaVersion() {
    try {
      if (!fs.existsSync(this.versionFile)) return null;
      const indexHtml = path.join(this.otaDistDir, "index.html");
      if (!fs.existsSync(indexHtml)) return null;
      const meta = JSON.parse(fs.readFileSync(this.versionFile, "utf8"));
      return meta?.version || null;
    } catch {
      return null;
    }
  }

  getEffectiveVersion() {
    const builtIn = this.getBuiltInVersion();
    const ota = this.getOtaVersion();
    if (ota && compareSemver(ota, builtIn) > 0) {
      return ota;
    }
    return builtIn;
  }

  getLoadHtmlPath() {
    const builtIn = this.getBuiltInVersion();
    const ota = this.getOtaVersion();
    if (ota && compareSemver(ota, builtIn) > 0) {
      const otaHtml = path.join(this.otaDistDir, "index.html");
      if (fs.existsSync(otaHtml)) {
        return { filePath: otaHtml, isOta: true };
      }
    }
    return {
      filePath: path.join(this.builtInDistDir, "index.html"),
      isOta: false,
    };
  }

  clearOtaFallback() {
    try {
      if (fs.existsSync(this.versionFile)) fs.unlinkSync(this.versionFile);
    } catch {
      // ignore
    }
  }

  async checkForUpdates() {
    if (this.checking) return { ok: true };
    this.checking = true;
    this.sendStatus({ status: "checking" });

    try {
      const res = await net.fetch(MANIFEST_URL, { cache: "no-store" });
      if (res.status === 404) {
        this.sendStatus({ status: "up-to-date" });
        return { ok: true };
      }
      if (!res.ok) {
        throw new Error(`Update server returned HTTP ${res.status}`);
      }

      const manifest = await res.json();
      if (!manifest?.version || !manifest?.url) {
        throw new Error("Invalid update manifest.");
      }

      const currentVersion = this.getEffectiveVersion();
      if (compareSemver(manifest.version, currentVersion) <= 0) {
        this.sendStatus({ status: "up-to-date" });
        return { ok: true };
      }

      this.sendStatus({ status: "available", version: manifest.version });

      // Download lightweight app-dist.zip (~350 KB)
      fs.mkdirSync(this.updateDir, { recursive: true });
      const zipPath = path.join(this.updateDir, "app-dist.zip");
      const zipRes = await net.fetch(manifest.url, { cache: "no-store" });
      if (!zipRes.ok) {
        throw new Error(`Failed to download update package (HTTP ${zipRes.status})`);
      }

      const totalBytes = Number(zipRes.headers.get("content-length")) || manifest.size || 0;
      const reader = zipRes.body?.getReader();
      const chunks = [];
      let received = 0;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(Buffer.from(value));
          received += value.length;
          if (totalBytes > 0) {
            this.sendStatus({
              status: "downloading",
              percent: Math.min(99, Math.round((received / totalBytes) * 100)),
            });
          }
        }
      } else {
        const ab = await zipRes.arrayBuffer();
        chunks.push(Buffer.from(ab));
      }

      fs.writeFileSync(zipPath, Buffer.concat(chunks));

      if (manifest.sha256) {
        const actual = sha256File(zipPath);
        if (actual.toLowerCase() !== manifest.sha256.toLowerCase()) {
          fs.unlinkSync(zipPath);
          throw new Error("Update checksum verification failed.");
        }
      }

      // Backup POS data before applying update
      if (this.storage) {
        this.storage.createRollingBackup("pre-update");
        this.storage.ensureDailyBackup();
      }

      const nextDir = path.join(this.updateDir, "dist_next");
      if (fs.existsSync(nextDir)) {
        fs.rmSync(nextDir, { recursive: true, force: true });
      }

      await expandZipWindows(zipPath, nextDir);

      if (!fs.existsSync(path.join(nextDir, "index.html"))) {
        throw new Error("Downloaded update package is missing index.html.");
      }

      if (fs.existsSync(this.otaDistDir)) {
        fs.rmSync(this.otaDistDir, { recursive: true, force: true });
      }
      fs.renameSync(nextDir, this.otaDistDir);
      fs.writeFileSync(
        this.versionFile,
        JSON.stringify({
          version: manifest.version,
          updatedAt: new Date().toISOString(),
        }),
        "utf8",
      );
      try {
        fs.unlinkSync(zipPath);
      } catch {
        // ignore
      }

      this.sendStatus({
        status: "downloaded",
        version: manifest.version,
      });
      return { ok: true };
    } catch (err) {
      const raw = err?.message || "";
      let friendly = "Unable to check for updates. Please check your internet connection.";
      if (/ENOTFOUND|ECONNREFUSED|ERR_INTERNET_DISCONNECTED|net::|fetch failed/i.test(raw)) {
        friendly = "You appear to be offline. Connect to the internet to check for updates.";
      } else if (raw) {
        friendly = raw.split("\n")[0].slice(0, 140);
      }
      this.sendStatus({ status: "error", message: friendly });
      return { ok: false, error: friendly };
    } finally {
      this.checking = false;
    }
  }

  installUpdate() {
    if (this.storage) {
      this.storage.createRollingBackup("pre-update");
      this.storage.ensureDailyBackup();
    }
    this.app.relaunch();
    this.app.exit(0);
  }
}

module.exports = { LightweightUpdater, compareSemver };
