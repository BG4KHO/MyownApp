import type { ReactNode } from "react";

interface SectionCardProps {
  title: string;
  meta?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function SectionCard({
  title,
  meta,
  className = "",
  children,
}: SectionCardProps) {
  return (
    <section className={`section-card ${className}`.trim()}>
      <header className="section-card-header">
        <h2>{title}</h2>
        {meta}
      </header>
      {children}
    </section>
  );
}
