import { useId, type ReactNode } from "react";

interface PageSectionProps {
  title?: string;
  children?: ReactNode;
}

export default function PageSection({ title, children }: PageSectionProps) {
  const headingId = useId();

  if (!title) return <div>{children}</div>;

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-3 flex items-baseline justify-between gap-2 sm:mb-5">
        <h2 id={headingId} className="min-w-0 ui-section-title break-words">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}
