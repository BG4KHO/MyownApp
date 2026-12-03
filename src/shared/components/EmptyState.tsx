import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-mark">+</div>
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}
