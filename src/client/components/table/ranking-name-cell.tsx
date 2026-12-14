import type { ReactNode } from "react";
import SafeLink from "@/client/components/ui/safe-link";
import { FALLBACK_DASH } from "@/shared/config/ui";
import { baseModelName } from "@/shared/utils/models";
import { cn } from "@/client/utils/cn";

const NAME_CLASS = "flex-1 min-w-0 ui-body font-medium break-words md:truncate";
const LINK_CLASS = cn(
  NAME_CLASS,
  "ui-motion focus-visible:underline focus-visible:outline-none hoverable:hover:underline",
);

export default function RankingNameCell({
  name,
  title,
  rank,
  href,
  suffix,
}: {
  name: string;
  title?: string;
  rank?: number | null;
  href?: string;
  suffix?: ReactNode;
}) {
  const displayName = baseModelName(name);
  return (
    <div className="flex min-w-0 items-center gap-2">
      {rank != null && <span className="w-6 shrink-0 text-right ui-meta tabular-nums">{rank}</span>}
      {href ? (
        <SafeLink href={href} className={LINK_CLASS} title={title ?? name}>
          {displayName || FALLBACK_DASH}
        </SafeLink>
      ) : (
        <p className={NAME_CLASS} title={title ?? name}>
          {displayName || FALLBACK_DASH}
        </p>
      )}
      {suffix}
    </div>
  );
}
