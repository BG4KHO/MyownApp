import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import {
  convertInboxNote,
  listOpenInboxNotes,
  type InboxConversionTarget,
} from "../../domain/inbox/service";
import { todayKey } from "../../domain/types";
import { EmptyState } from "../../shared/components/EmptyState";
import { useToast } from "../../shared/components/ToastProvider";

const targetLabels: Record<InboxConversionTarget, string> = {
  today: "转为今日安排",
  content: "转为自媒体内容",
  development: "转为开发事项",
  consulting: "转为咨询跟进",
};

export function InboxPanel({ onConverted }: { onConverted?: () => void }) {
  const notes = useLiveQuery(() => listOpenInboxNotes(), []);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const { notify } = useToast();

  const convert = async (id: string, target: InboxConversionTarget) => {
    setWorkingId(id);
    try {
      await convertInboxNote(id, target, todayKey());
      notify({ message: "备忘已转换" });
      onConverted?.();
    } catch (error) {
      notify({
        message: error instanceof Error ? error.message : "转换失败",
      });
    } finally {
      setWorkingId(null);
    }
  };

  if (!notes) return <p className="muted">正在读取收件箱…</p>;
  if (notes.length === 0) {
    return (
      <EmptyState
        title="收件箱是空的"
        description="快速备忘会先来到这里，再转换成正式记录。"
      />
    );
  }

  return (
    <div className="inbox-list">
      {notes.map((note) => (
        <article className="inbox-note" key={note.id}>
          <p>{note.text}</p>
          <time>{new Date(note.createdAt).toLocaleString("zh-CN")}</time>
          <div className="inbox-actions">
            {(Object.keys(targetLabels) as InboxConversionTarget[]).map(
              (target) => (
                <button
                  className="quiet-button"
                  disabled={workingId === note.id}
                  key={target}
                  onClick={() => void convert(note.id, target)}
                  type="button"
                >
                  {targetLabels[target]}
                </button>
              ),
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
