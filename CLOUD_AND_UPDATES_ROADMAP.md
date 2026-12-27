# Cloud Backup & Auto-Update Roadmap — Al Rashid Auto Spare Parts

> **Purpose:** Reference blueprint for adding **Auto-Updates (`electron-updater` + GitHub Releases)** and **Encrypted Cloud Backups (Supabase Storage)** later, plus compatibility rules to follow in all interim changes.

---

## Current Architecture Baseline
- **App Name / Product:** `Al Rashid Auto Spare Parts` (`com.alrashid.autospareparts.pos`)
- **Frontend:** Vite + React + TypeScript (`src/App.tsx` using `HashRouter`, `vite.config.ts` with `base: "./"`)
- **State & Persistence:** Zustand (`src/stores/inventoryStore.ts`, key `alrashid-pos.v1`) routed through `window.desktopAPI` (`electron/preload.cjs`)
- **Desktop Main Process:** `electron/main.cjs` (single-instance lock, IPC handlers, rolling & quit backups)
- **Local Storage Engine:** `electron/storage.cjs` (`SecurePosStorage`)
  - Primary vault: `%APPDATA%\al-rashid-auto-spare-parts\pos-data\store.dat` (AES-256-GCM + Windows DPAPI via `safeStorage` + SHA-256 checksum + atomic `.tmp` → `fsync` → `.bak` → rename)
  - Rolling snapshots: `%APPDATA%\al-rashid-auto-spare-parts\pos-data\backups\` (30 max)
  - Daily portable backups: `Documents\Al Rashid Auto Spare Parts Backups\al-rashid-pos-YYYY-MM-DD.alrashid` (30 days max)
- **Backup UI:** `src/components/DataSafetyDialog.tsx` (opened from `src/components/Sidebar.tsx`)

---

## Compatibility Rules for All Interim Changes
Any new features or bug fixes added before implementing cloud backup & auto-updates **must** follow these rules:
1. **Single State Source of Truth:** Store all persistent business data (products, categories, orders, deletions, shortcuts, settings, etc.) inside `useInventoryStore` (`partialize` in `src/stores/inventoryStore.ts`) so `SecurePosStorage` automatically protects, backs up, exports, and syncs everything in one payload.
2. **Never Rely on Browser `localStorage` Directly:** Always go through `useInventoryStore` / `window.desktopAPI` IPC so desktop data is never split outside `store.dat`.
3. **Keep `electron/storage.cjs` Portable Envelope Format:** Any future schema changes in `inventoryStore.ts` must increment `version` and provide a `migrate` function so older `.alrashid` backups and cloud snapshots restore cleanly.
4. **Keep `electron/main.cjs` + `electron/preload.cjs` Context-Isolated:** Keep `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and expose new desktop/cloud capabilities only through `window.desktopAPI`.
5. **Keep `package.json` `build` Config Clean:** Maintain `appId`, `productName`, `version` (SemVer), `directories.output: "release"`, and `win.target: ["nsis", "portable"]` so `electron-updater` can be enabled without restructuring.

---

## Phase A: Auto-Updates (`electron-updater` + GitHub Releases)

### 1. Dependencies & Build Config
- Install `electron-updater` as a production dependency (`npm install electron-updater`).
- In `package.json` under `"build"`, add:
  ```json
  "publish": [
    {
      "provider": "github",
      "owner": "<GITHUB_OWNER>",
      "repo": "<GITHUB_REPO>"
    }
  ]
  ```
- Keep `version` in `package.json` strictly SemVer (`1.0.0`, `1.0.1`, etc.).

### 2. Main Process (`electron/main.cjs`) & Preload (`electron/preload.cjs`)
- Initialize `autoUpdater` from `electron-updater` when `!devUrl` (packaged app only).
- On startup (and optional periodic check / manual **"Check for Updates"** button):
  - Check `latest.yml` on GitHub Releases when online.
  - On `update-available`: download in background without interrupting billing.
  - On `update-downloaded`:
    - Trigger `storage.createRollingBackup("pre-update")` and `storage.ensureDailyBackup()`.
    - Notify renderer via IPC (`pos:updateStatus`) so the user sees **"Update vX.Y.Z ready — Restart to install"** (or install on quit).
- Expose via `window.desktopAPI`:
  - `checkForUpdates()`
  - `installUpdate()`
  - `onUpdateStatus(callback)`

### 3. Release Workflow
- Bump `version` in `package.json`.
- Build & publish with `GH_TOKEN` set (`npm run desktop:build -- --publish always`) or via a GitHub Actions workflow triggered on `v*` tags to upload the NSIS `.exe`, `.blockmap`, and `latest.yml` to GitHub Releases.
- *(Note: If using a private GitHub repo, configure a read-only token for `electron-updater`.)*

---

## Phase B: Encrypted Cloud Backup (Supabase Storage)

### 1. Supabase Project Setup (One-Time)
- Create a Supabase project and a **private** Storage bucket named `pos-backups`.
- **Security Rule:** Never embed a Supabase `service_role` key in the Electron app.
  - Create a dedicated Supabase Auth account for the client (e.g. `alrashid-pos@<domain>`) and apply a Storage RLS policy restricting read/write to `pos-backups/al-rashid/*`, **or** route uploads through a Supabase Edge Function with a device token.

### 2. Cross-PC Encryption (`electron/cloudBackup.cjs`)
- **Important:** Local `store.dat` uses Windows DPAPI (`safeStorage`), which cannot be decrypted on a different PC if the shop PC fails.
- Cloud backups must use **AES-256-GCM** encrypted with a key derived from a **Recovery Passphrase** (`crypto.scryptSync` + random salt + 12-byte IV + GCM auth tag) before leaving the PC.
- Envelope format for cloud files (`.alrashid.enc`):
  ```json
  {
    "format": "alrashid-pos-cloud-backup",
    "version": 1,
    "appVersion": "1.0.0",
    "createdAt": "ISO-8601",
    "checksum": "<sha256-of-plaintext-json>",
    "salt": "<base64>",
    "iv": "<base64>",
    "tag": "<base64>",
    "data": "<base64-ciphertext>"
  }
  ```

### 3. Offline-First Background Sync Behavior
- **Never block local writes:** `writeStore()` always completes locally first.
- Track `lastUploadedChecksum` in `pos-data/cloud-state.json`.
- When online (`net.isOnline()`) and checksum changed:
  - Upload `al-rashid/latest.alrashid.enc`
  - Upload daily snapshot `al-rashid/daily/YYYY-MM-DD.alrashid.enc` (prune snapshots older than 60–90 days)
- Run sync check every 15–30 minutes, on network reconnect, and on `before-quit` (with short timeout so quit isn't hung).
- If offline, queue silently and retry on next check.

### 4. UI Additions (`src/components/DataSafetyDialog.tsx`)
- Display **Cloud Sync Status** (`Synced <time>`, `Syncing...`, or `Offline — waiting to sync`).
- Add **"Sync Now"** button.
- Add **"Restore from Cloud"** flow (prompts for Recovery Passphrase, downloads `latest.alrashid.enc` or selected daily snapshot, verifies SHA-256 checksum, creates a `pre-restore` local backup, writes via `storage.writeStore()`, and rehydrates `useInventoryStore`).
