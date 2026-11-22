import { cn } from "@/client/utils/cn";

const DOT_SIZE_CLASS = { sm: "w-2 h-2", md: "w-2.5 h-2.5" } as const;

interface DotProps {
  size?: keyof typeof DOT_SIZE_CLASS;
  color?: string;
  className?: string;
}

export default function Dot({ size = "md", color, className }: DotProps) {
  return (
    <span
      className={cn("inline-block shrink-0 rounded-full", DOT_SIZE_CLASS[size], className)}
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}
