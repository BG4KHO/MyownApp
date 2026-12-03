import { useState, type KeyboardEvent } from "react";
import { createInboxNote } from "../../domain/inbox/service";
import { SaveStatus, type SaveState } from "../../shared/components/SaveStatus";
import { useToast } from "../../shared/components/ToastProvider";

interface QuickCaptureFormProps {
  compact?: boolean;
  onSaved?: () => void;
}

export function QuickCaptureForm({
  compact = false,
  onSaved,
}: QuickCaptureFormProps) {
  const [text, setText] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const { notify } = useToast();

  const save = async () => {
    if (!text.trim()) return;
    setSaveState("saving");
    try {
      await createInboxNote(text);
      setText("");
      setSaveState("saved");
      notify({ message: "已保存到收件箱" });
      onSaved?.();
    } catch {
      setSaveState("error");
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && event.ctrlKey) {
      event.preventDefault();
      void save();
    }
  };

  return (
    <div className={`quick-capture${compact ? " compact" : ""}`}>
      <textarea
        aria-label="快速备忘内容"
        autoFocus={compact}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="记录一个想法、待办或稍后要处理的事情…"
        rows={compact ? 3 : 4}
        value={text}
      />
      <div className="quick-capture-footer">
        <span className="muted">Ctrl + Enter 保存</span>
        <div className="inline-actions">
          <SaveStatus state={saveState} />
          <button
            className="primary-button"
            disabled={!text.trim() || saveState === "saving"}
            onClick={() => void save()}
            type="button"
          >
            保存到收件箱
          </button>
        </div>
      </div>
    </div>
  );
}
