import { useEffect, useState } from "react";
import { ShieldCheck, Download, Upload, FolderOpen, HardDrive, RefreshCw, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useInventoryStore } from "@/stores/inventoryStore";
import type { DesktopStorageInfo, UpdateStatusPayload } from "@/vite-env";

interface DataSafetyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DataSafetyDialog = ({ open, onOpenChange }: DataSafetyDialogProps) => {
  const isDesktop = Boolean(window.desktopAPI?.isDesktop);
  const [info, setInfo] = useState<DesktopStorageInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [appVersion, setAppVersion] = useState<string>("");
  const [updateState, setUpdateState] = useState<UpdateStatusPayload | null>(null);

  const loadInfo = async () => {
    if (!window.desktopAPI?.isDesktop) return;
    try {
      const [res, ver] = await Promise.all([
        window.desktopAPI.getStorageInfo(),
        window.desktopAPI.getAppVersion?.() ?? Promise.resolve(""),
      ]);
      setInfo(res);
      if (ver) setAppVersion(ver);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (open) {
      loadInfo();
    }
  }, [open]);

  useEffect(() => {
    if (!window.desktopAPI?.onUpdateStatus) return;
    return window.desktopAPI.onUpdateStatus((payload) => {
      setUpdateState(payload);
      if (payload.status === "up-to-date") {
        toast.success("You are on the latest version.");
      } else if (payload.status === "available") {
        toast.info(`Update v${payload.version ?? ""} found — downloading...`);
      } else if (payload.status === "downloaded") {
        toast.success(`Update v${payload.version ?? ""} is ready to install!`);
      } else if (payload.status === "error") {
        toast.error(payload.message || "Could not check for updates.");
      }
    });
  }, []);

  const handleCheckUpdates = async () => {
    if (!window.desktopAPI?.checkForUpdates) return;
    setUpdateState({ status: "checking" });
    const res = await window.desktopAPI.checkForUpdates();
    if (!res.ok) {
      setUpdateState({ status: "error", message: res.error });
      toast.error(res.error || "Failed to check for updates");
    }
  };

  const handleExport = async () => {
    if (!window.desktopAPI?.isDesktop) {
      const raw = localStorage.getItem("alrashid-pos.v1") ?? localStorage.getItem("billsstore.v1");
      if (!raw) {
        toast.error("No saved data found to export yet.");
        return;
      }
      const blob = new Blob([raw], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `al-rashid-pos-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup downloaded");
      return;
    }

    setBusy(true);
    try {
      const res = await window.desktopAPI.exportBackup();
      if (res.ok) {
        toast.success(`Backup saved to ${res.path}`);
        await loadInfo();
      } else if (!res.canceled) {
        toast.error(res.error || "Failed to export backup");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    if (!window.desktopAPI?.isDesktop) {
      toast.info("Use the desktop app to restore encrypted backups.");
      return;
    }

    setBusy(true);
    try {
      const res = await window.desktopAPI.importBackup();
      if (res.ok) {
        await useInventoryStore.persist.rehydrate();
        toast.success("Backup restored successfully");
        await loadInfo();
      } else if (!res.canceled) {
        toast.error(res.error || "Failed to restore backup");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            Data Security &amp; Backups
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Storage Mode</span>
              <span className="font-medium flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5 text-primary" />
                {isDesktop ? "Local Desktop Vault" : "Browser Storage"}
              </span>
            </div>

            {isDesktop && info && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Encryption</span>
                  <span className="font-medium text-emerald-500">
                    {info.encrypted ? "AES-256-GCM (Windows DPAPI)" : "SHA-256 Verified"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Auto Backups</span>
                  <span className="font-medium">{info.backupCount} snapshots</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Last Saved</span>
                  <span className="font-medium">
                    {info.lastSavedAt
                      ? new Date(info.lastSavedAt).toLocaleString()
                      : "Pending first change"}
                  </span>
                </div>
                <div className="pt-1 border-t border-border/60 text-xs text-muted-foreground break-all">
                  <div><span className="font-medium text-foreground">Data:</span> {info.dataDir}</div>
                  <div className="mt-1"><span className="font-medium text-foreground">Backups:</span> {info.backupDir}</div>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              <Download className="h-4 w-4" />
              Export Backup
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleImport}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              Restore Backup
            </button>
          </div>

          {isDesktop && (
            <>
              <button
                type="button"
                onClick={() => window.desktopAPI?.openBackupFolder()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                <FolderOpen className="h-4 w-4" />
                Open Daily Backups Folder
              </button>

              <div className="pt-3 border-t border-border/60 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Software Version</span>
                  <span className="font-medium">{appVersion ? `v${appVersion}` : "Desktop"}</span>
                </div>

                {updateState?.status === "downloaded" ? (
                  <button
                    type="button"
                    onClick={() => window.desktopAPI?.installUpdate?.()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
                  >
                    <Sparkles className="h-4 w-4" />
                    Restart &amp; Install Update {updateState.version ? `v${updateState.version}` : ""}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={updateState?.status === "checking" || updateState?.status === "downloading"}
                    onClick={handleCheckUpdates}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        updateState?.status === "checking" || updateState?.status === "downloading"
                          ? "animate-spin"
                          : ""
                      }`}
                    />
                    {updateState?.status === "checking"
                      ? "Checking for updates..."
                      : updateState?.status === "downloading"
                        ? `Downloading update (${updateState.percent ?? 0}%)...`
                        : "Check for Updates"}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
