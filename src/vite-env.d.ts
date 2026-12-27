/// <reference types="vite/client" />

export interface DesktopStorageInfo {
  encrypted: boolean;
  dataDir: string;
  backupDir: string;
  backupCount: number;
  lastSavedAt: string | null;
}

export interface DesktopAPI {
  isDesktop: boolean;
  readStore: () => Promise<string | null>;
  writeStore: (value: string) => Promise<boolean>;
  exportBackup: () => Promise<{ ok: boolean; path?: string; canceled?: boolean; error?: string }>;
  importBackup: () => Promise<{ ok: boolean; data?: string; canceled?: boolean; error?: string }>;
  getStorageInfo: () => Promise<DesktopStorageInfo>;
  openBackupFolder: () => Promise<void>;
  saveFile?: (opts: {
    defaultFilename: string;
    content: string;
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<{ ok: boolean; path?: string; canceled?: boolean; error?: string }>;
}

declare global {
  interface Window {
    desktopAPI?: DesktopAPI;
  }
}
