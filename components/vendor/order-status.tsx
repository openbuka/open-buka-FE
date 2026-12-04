import { StatusPill, type StatusTone } from "@/components/workspace/records";
import type { VendorOrderStatus } from "@/lib/vendor-orders";
import styles from "./order-desk.module.css";

export const orderStages = {
  New: {
    label: "In queue",
    description: "Awaiting decision",
    tone: "attention",
  },
  Preparing: {
    label: "Preparing",
    description: "In the kitchen",
    tone: "info",
  },
  Ready: {
    label: "Ready",
    description: "Ready to hand off",
    tone: "attention",
  },
  Completed: { label: "Delivered", description: "Completed", tone: "success" },
} satisfies Record<
  VendorOrderStatus,
  { label: string; description: string; tone: StatusTone }
>;

export function OrderStatus({
  status,
  dashboard,
}: {
  status: VendorOrderStatus;
  dashboard: boolean;
}) {
  return (
    <span className={styles.pill} data-stage={status}>
      <StatusPill tone={orderStages[status].tone}>
        {dashboard ? status : orderStages[status].label}
      </StatusPill>
    </span>
  );
}
