import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "./ToastProvider";

interface DeleteActionProps {
  targetName: string;
  description?: string;
  compact?: boolean;
  label?: string;
  onDelete: () => Promise<unknown> | unknown;
  onDeleted?: () => void;
}

export function DeleteAction({
  targetName,
  description = `“${targetName}”将移入回收站，可从数据与设置中恢复。`,
  compact = false,
  label = "删除",
  onDelete,
  onDeleted,
}: DeleteActionProps) {
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const { notify } = useToast();

  const confirm = async () => {
    setWorking(true);
    try {
      await onDelete();
      setOpen(false);
      notify({ message: "已移入回收站" });
      onDeleted?.();
    } catch (error) {
      notify({
        message: error instanceof Error ? error.message : "删除失败",
      });
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <button
        aria-label={`删除${targetName}`}
        className={compact ? "icon-button delete-icon" : "danger-button"}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        type="button"
      >
        {compact ? "×" : label}
      </button>
      <ConfirmDialog
        open={open}
        title={`删除${targetName}？`}
        description={description}
        confirmLabel={working ? "删除中…" : "确认删除"}
        dangerous
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          if (!working) void confirm();
        }}
      />
    </>
  );
}
