import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "../../db/database";
import {
  backupFileName,
  backupSummary,
  clearAllData,
  createBackup,
  parseBackup,
  restoreBackup,
  type BackupEnvelope,
} from "../../db/backup";
import { storageEstimate } from "../../db/repository";
import {
  listTrash,
  permanentlyDeleteTrashItem,
  restoreTrashItem,
  type TrashItem,
} from "../../domain/trash/service";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog";
import { EmptyState } from "../../shared/components/EmptyState";
import { PageHeader } from "../../shared/components/PageHeader";
import { SectionCard } from "../../shared/components/SectionCard";
import { useToast } from "../../shared/components/ToastProvider";
import { InterfaceStylePicker } from "./InterfaceStylePicker";

const countTables = [
  ["收件箱", "inbox"],
  ["今日计划", "todayItems"],
  ["自媒体", "contentItems"],
  ["开发事项", "devIssues"],
  ["咨询客户", "consultingClients"],
  ["训练记录", "fitnessSessions"],
  ["饮食记录", "mealEntries"],
  ["游戏", "games"],
] as const;

export function DataPage() {
  const [preview, setPreview] = useState<{
    backup: BackupEnvelope;
    summary: ReturnType<typeof backupSummary>;
  } | null>(null);
  const [trashTarget, setTrashTarget] = useState<TrashItem | null>(null);
  const [clearStep, setClearStep] = useState(0);
  const [importError, setImportError] = useState("");
  const [now] = useState(() => Date.now());
  const { notify } = useToast();

  const counts = useLiveQuery(
    () =>
      Promise.all(
        countTables.map(async ([label, table]) => ({
          label,
          count: await db.table(table).count(),
        })),
      ),
    [],
    [],
  );
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);
  const meta = useLiveQuery(() => db.appMeta.get("app-meta"), []);
  const trash = useLiveQuery(() => listTrash(), [], []);
  const storage = useLiveQuery(() => storageEstimate(), [], {
    usage: 0,
    quota: 0,
  });

  const exportBackup = async () => {
    const backup = await createBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = backupFileName();
    anchor.click();
    URL.revokeObjectURL(url);
    notify({ message: "完整备份已导出" });
  };

  const selectImport = async (file: File | undefined) => {
    setImportError("");
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      setPreview({ backup, summary: backupSummary(backup) });
    } catch (error) {
      setPreview(null);
      setImportError(error instanceof Error ? error.message : "读取备份失败");
    }
  };

  const confirmRestore = async () => {
    if (!preview) return;
    try {
      await restoreBackup(preview.backup);
      setPreview(null);
      notify({ message: "数据已从备份恢复" });
    } catch (error) {
      notify({
        message: error instanceof Error ? error.message : "恢复失败，当前数据未改变",
      });
    }
  };

  const clearData = async () => {
    await clearAllData();
    setClearStep(0);
    notify({ message: "全部业务数据已清空" });
  };

  const updateSetting = async (changes: Record<string, unknown>) => {
    if (!settings) return;
    await db.settings.put({
      ...settings,
      ...changes,
      updatedAt: new Date().toISOString(),
    });
  };

  const backupAgeDays = meta?.lastBackupAt
    ? Math.floor(
        (now - new Date(meta.lastBackupAt).getTime()) / 86_400_000,
      )
    : null;

  return (
    <>
      <PageHeader
        eyebrow="LOCAL DATA"
        title="数据与设置"
        description="数据只保存在当前浏览器。定期导出备份，是保护长期记录的必要步骤。"
      />

      {backupAgeDays === null || backupAgeDays > 7 ? (
        <div className="warning-banner">
          已超过七天没有完整备份，建议现在导出一次 JSON 文件。
        </div>
      ) : null}

      <div className="data-grid">
        <SectionCard
          className="interface-settings-card"
          title="界面风格"
        >
          <div className="interface-settings-copy">
            <p>功能和数据保持一致，只改变视觉系统。设置会保存在本地数据文件中。</p>
            <InterfaceStylePicker
              onChange={(interfaceStyle) =>
                void updateSetting({ interfaceStyle })
              }
              value={settings?.interfaceStyle ?? "liquid"}
            />
            <div className="appearance-theme-row">
              <div>
                <strong>界面主题</strong>
                <p>选择适合长时间使用的明暗风格。</p>
              </div>
              <div
                aria-label="界面主题"
                className="theme-choice"
                role="group"
              >
                <button
                  aria-pressed={settings?.theme !== "dark"}
                  className={settings?.theme !== "dark" ? "active" : ""}
                  onClick={() => void updateSetting({ theme: "light" })}
                  type="button"
                >
                  <span aria-hidden="true">☼</span>
                  浅色
                </button>
                <button
                  aria-pressed={settings?.theme === "dark"}
                  className={settings?.theme === "dark" ? "active" : ""}
                  onClick={() => void updateSetting({ theme: "dark" })}
                  type="button"
                >
                  <span aria-hidden="true">◐</span>
                  深色
                </button>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="数据概览">
          <div className="count-grid">
            {counts.map((item) => (
              <div key={item.label}>
                <strong>{item.count}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className="data-footnotes">
            <span>本地占用约 {Math.ceil(storage.usage / 1024)} KB</span>
            <span>
              最近备份：
              {meta?.lastBackupAt
                ? new Date(meta.lastBackupAt).toLocaleString("zh-CN")
                : "尚未备份"}
            </span>
            <span>固定访问地址：http://127.0.0.1:5173</span>
          </div>
        </SectionCard>

        <SectionCard title="备份与恢复">
          <div className="data-actions">
            <button className="primary-button" onClick={() => void exportBackup()}>
              导出完整备份
            </button>
            <label className="quiet-button file-button">
              选择备份文件
              <input
                accept="application/json,.json"
                onChange={(event) => void selectImport(event.target.files?.[0])}
                type="file"
              />
            </label>
          </div>
          {importError ? <p className="form-error">{importError}</p> : null}
          {preview ? (
            <div className="import-preview">
              <strong>准备恢复备份</strong>
              <p>
                导出时间：
                {new Date(preview.summary.exportedAt).toLocaleString("zh-CN")}
              </p>
              <p>
                数据版本 {preview.summary.schemaVersion} · 共{" "}
                {preview.summary.totalRecords} 条记录
              </p>
              <button className="danger-button" onClick={() => void confirmRestore()}>
                确认覆盖当前数据
              </button>
            </div>
          ) : null}
        </SectionCard>

        <SectionCard title="应用设置">
          {settings ? (
            <div className="form-grid settings-form">
              <label className="field span-2">
                工作台名称
                <input
                  defaultValue={settings.workspaceName ?? "生活工作台"}
                  onBlur={(event) => {
                    const workspaceName = event.target.value.trim();
                    if (workspaceName) void updateSetting({ workspaceName });
                  }}
                />
              </label>
              <label className="field">
                每周开始
                <select
                  value={settings.weekStartsOn}
                  onChange={(event) =>
                    void updateSetting({ weekStartsOn: Number(event.target.value) })
                  }
                >
                  <option value="1">周一</option>
                  <option value="0">周日</option>
                </select>
              </label>
              <label className="field">
                界面密度
                <select
                  value={settings.density}
                  onChange={(event) =>
                    void updateSetting({ density: event.target.value })
                  }
                >
                  <option value="comfortable">舒适</option>
                  <option value="compact">紧凑</option>
                </select>
              </label>
              <label className="field">
                重量单位
                <select
                  value={settings.weightUnit}
                  onChange={(event) =>
                    void updateSetting({ weightUnit: event.target.value })
                  }
                >
                  <option value="kg">kg</option>
                  <option value="lb">lb</option>
                </select>
              </label>
            </div>
          ) : null}
        </SectionCard>

        <SectionCard title="回收站">
          {trash.length ? (
            <div className="trash-list">
              {trash.map((item) => (
                <div key={`${item.tableName}-${item.id}`}>
                  <span>{item.module}</span>
                  <strong>{item.title}</strong>
                  <time>{new Date(item.deletedAt).toLocaleDateString("zh-CN")}</time>
                  <button
                    className="quiet-button"
                    onClick={() =>
                      void restoreTrashItem(item.tableName, item.id).then(() =>
                        notify({ message: "记录已恢复" }),
                      )
                    }
                  >
                    恢复
                  </button>
                  <button
                    className="quiet-button"
                    onClick={() => setTrashTarget(item)}
                  >
                    永久删除
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="回收站是空的" description="普通删除的记录会保留在这里。" />
          )}
        </SectionCard>

        <SectionCard className="danger-zone" title="危险操作">
          <p>
            清空全部业务数据不会删除应用设置，但会移除所有模块记录和关联关系。执行前请先导出备份。
          </p>
          <button className="danger-button" onClick={() => setClearStep(1)}>
            清空全部数据
          </button>
        </SectionCard>
      </div>

      <ConfirmDialog
        open={Boolean(trashTarget)}
        title="永久删除记录"
        description={`“${trashTarget?.title ?? ""}”将无法恢复。`}
        confirmLabel="永久删除"
        dangerous
        onCancel={() => setTrashTarget(null)}
        onConfirm={() => {
          if (!trashTarget) return;
          void permanentlyDeleteTrashItem(
            trashTarget.tableName,
            trashTarget.id,
          ).then(() => {
            setTrashTarget(null);
            notify({ message: "记录已永久删除" });
          });
        }}
      />

      <ConfirmDialog
        open={clearStep === 1}
        title="确认清空全部数据？"
        description="该操作会删除所有模块记录。建议先导出备份，并再次确认。"
        confirmLabel="继续"
        dangerous
        onCancel={() => setClearStep(0)}
        onConfirm={() => setClearStep(2)}
      />
      <ConfirmDialog
        open={clearStep === 2}
        title="最后确认"
        description="清空后本地模块记录将无法从应用内恢复，除非已有备份文件。"
        confirmLabel="彻底清空"
        dangerous
        onCancel={() => setClearStep(0)}
        onConfirm={() => void clearData()}
      />
    </>
  );
}
