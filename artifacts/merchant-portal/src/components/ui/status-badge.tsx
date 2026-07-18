import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const normalizedStatus = status.toLowerCase();

  let variant: "default" | "success" | "warning" | "destructive" | "info" = "default";

  switch (normalizedStatus) {
    case "active":
    case "approved":
    case "online":
      variant = "success";
      break;
    case "pending":
    case "processing":
    case "maintenance":
      variant = "warning";
      break;
    case "inactive":
    case "declined":
    case "suspended":
    case "failed":
    case "reversed":
    case "offline":
      variant = "destructive";
      break;
    case "on_hold":
      variant = "info";
      break;
  }

  return (
    <Badge variant={variant}>
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

/** Distinct outlined-pill style for payout status (paid / pending). */
export function PayoutBadge({ status }: { status: string }) {
  const isPaid = status.toLowerCase() === "paid";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        isPaid
          ? "border-emerald-400 text-emerald-700 dark:text-emerald-400"
          : "border-amber-400 text-amber-700 dark:text-amber-400",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          isPaid ? "bg-emerald-500" : "bg-amber-500",
        )}
      />
      {status}
    </span>
  );
}
