import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status, type = "status" }: { status: string, type?: "status" | "payout" }) {
  const normalizedStatus = status.toLowerCase();
  
  let variant: "default" | "success" | "warning" | "destructive" | "info" = "default";
  
  switch(normalizedStatus) {
    case "active":
    case "approved":
    case "online":
    case "paid":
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
      {status.replace("_", " ")}
    </Badge>
  );
}
