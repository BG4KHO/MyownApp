export type SaveState = "idle" | "saving" | "saved" | "error";

interface SaveStatusProps {
  state: SaveState;
  message?: string;
}

export function SaveStatus({ state, message }: SaveStatusProps) {
  if (state === "idle") return null;
  const labels: Record<Exclude<SaveState, "idle">, string> = {
    saving: "保存中…",
    saved: message ?? "已保存",
    error: message ?? "保存失败",
  };
  return (
    <span className={`save-status ${state}`} role="status">
      {labels[state]}
    </span>
  );
}
