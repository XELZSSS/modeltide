import { cn } from "@/client/utils/cn";

interface CardHeaderProps {
  title?: string;
  subtitle?: string;
  className?: string;
}

export default function CardHeader({ title, subtitle, className }: CardHeaderProps) {
  const hasSubtitle = subtitle != null && subtitle !== "";

  if (!hasSubtitle) return <p className={cn("ui-card-title", className, "mb-3")}>{title}</p>;

  return (
    <div className={cn("mb-3 min-w-0", className)}>
      <p className="mb-0.5 ui-card-title">{title}</p>
      <p className="ui-caption">{subtitle}</p>
    </div>
  );
}
