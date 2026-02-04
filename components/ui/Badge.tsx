import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-pill transition-colors",
  {
    variants: {
      variant: {
        default: "bg-surface-subtle text-foreground-secondary border border-border",
        success: "bg-success/15 text-success border border-success/20",
        warning: "bg-warning/15 text-warning border border-warning/20",
        error: "bg-error/15 text-error border border-error/20",
        accent: "bg-accent/15 text-accent border border-accent/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}

interface ConfidenceBadgeProps {
  level: "high" | "medium" | "low";
  className?: string;
}

export function ConfidenceBadge({ level, className }: ConfidenceBadgeProps) {
  const config = {
    high: { variant: "success" as const, label: "Alta", dots: 3 },
    medium: { variant: "warning" as const, label: "Media", dots: 2 },
    low: { variant: "error" as const, label: "Baja", dots: 1 },
  };

  const { variant, label, dots } = config[level];

  return (
    <Badge variant={variant} className={cn("text-[11px] font-normal", className)}>
      <span className="flex gap-0.5">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "w-1 h-1 rounded-full",
              i <= dots ? "bg-current" : "bg-current/30"
            )}
          />
        ))}
      </span>
      <span>Confianza {label}</span>
    </Badge>
  );
}
