import { useActionState, useRef, useState, type Ref } from "react";
import { ArrowRight } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { advanceVendorOrderAction } from "@/app/vendor/actions";
import { WorkspaceButton, WorkspaceCard } from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import { formatCalendarDate } from "@/lib/calendar-date";
import {
  getVendorOrderDate,
  getVendorOrderItems,
  getVendorOrderTime,
  nextVendorOrderStatus,
  type VendorOrder,
  type VendorOrderStatus,
} from "@/lib/vendor-orders";
import { orderStages, OrderStatus } from "./order-status";
import styles from "./order-desk.module.css";

export type OrderFeedback = { message?: string; error?: string };

const actions = {
  New: { label: "Accept order", question: (ref) => `Accept order ${ref}?` },
  Preparing: {
    label: "Mark ready",
    question: (ref) => `Mark order ${ref} as ready?`,
  },
  Ready: {
    label: "Complete handoff",
    question: (ref) => `Complete handoff for order ${ref}?`,
  },
} satisfies Record<
  Exclude<VendorOrderStatus, "Completed">,
  { label: string; question: (ref: string) => string }
>;

function OrderAction({
  order,
  workspaceId,
  onFeedback,
  onConfirmedClose,
  dashboard,
}: {
  order: VendorOrder;
  workspaceId: string;
  onFeedback: (feedback: OrderFeedback) => void;
  onConfirmedClose: () => void;
  dashboard: boolean;
}) {
  const [open, setOpen] = useState(false);
  const submitted = useRef(false);
  const [feedback, submit, pending] = useActionState<
    Awaited<ReturnType<typeof advanceVendorOrderAction>>,
    FormData
  >(async (previous, data) => {
    submitted.current = true;
    const result = await advanceVendorOrderAction(previous, data);
    onFeedback(result);
    // A changed status unmounts this dialog once the refreshed list is ready for focus.
    if (!result.statusChanged) setOpen(false);
    return result;
  }, {});
  const next = nextVendorOrderStatus(order.status);
  if (order.status === "Completed" || !next) return null;
  const updating = pending || feedback.statusChanged;
  const { label, question } = actions[order.status];
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(value) => {
        if (updating) return;
        if (value) submitted.current = false;
        setOpen(value);
      }}
    >
      <AlertDialog.Trigger asChild>
        <WorkspaceButton
          className={styles.advance}
          aria-label={`${label} ${order.ref}`}
        >
          {label}
          <ArrowRight size={15} aria-hidden="true" />
        </WorkspaceButton>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={styles.confirmOverlay} />
        <AlertDialog.Content
          className={`ob-workspace ${styles.confirmDialog}`}
          onCloseAutoFocus={(event) => {
            if (submitted.current) {
              event.preventDefault();
              onConfirmedClose();
            }
          }}
        >
          <AlertDialog.Title className={styles.confirmTitle}>
            {question(order.ref)}
          </AlertDialog.Title>
          <AlertDialog.Description className={styles.confirmDescription}>
            The {order.channel.toLowerCase()} order for {order.customer} will
            move from{" "}
            <strong>
              {dashboard ? order.status : orderStages[order.status].label}
            </strong>{" "}
            to <strong>{dashboard ? next : orderStages[next].label}</strong>.
          </AlertDialog.Description>
          <form
            action={submit}
            className={styles.confirmActions}
            aria-busy={updating}
          >
            <input type="hidden" name="workspaceId" value={workspaceId} />
            <input type="hidden" name="ref" value={order.ref} />
            <input type="hidden" name="status" value={order.status} />
            <AlertDialog.Cancel asChild>
              <WorkspaceButton disabled={updating}>Cancel</WorkspaceButton>
            </AlertDialog.Cancel>
            <WorkspaceButton
              type="submit"
              variant="primary"
              disabled={updating}
            >
              {updating ? "Updating…" : label}
            </WorkspaceButton>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function OrderReceipt({
  order,
  outletName,
  workspaceId,
  dashboard,
  canAdvance,
  headingRef,
  onFeedback,
  onConfirmedClose,
}: {
  order: VendorOrder;
  outletName: string;
  workspaceId: string;
  dashboard: boolean;
  canAdvance: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  onFeedback: (feedback: OrderFeedback) => void;
  onConfirmedClose: () => void;
}) {
  const date = getVendorOrderDate(order, "");
  const placed = [date && formatCalendarDate(date), getVendorOrderTime(order)]
    .filter(Boolean)
    .join(" · ");
  const payment = order.payment;
  return (
    <WorkspaceCard className={styles.ticket}>
      <div className={styles.ticketHeader}>
        <span className={styles.label}>Selected order</span>
        <h2 id="vendor-selected-ticket" ref={headingRef} tabIndex={-1}>
          <span className="sr-only">Order </span>
          {order.ref}
        </h2>
        <div className={styles.ticketStatus}>
          <OrderStatus status={order.status} dashboard={dashboard} />
          {placed ? (
            <span>Placed {placed}</span>
          ) : (
            order.status !== "Completed" && <span>Wait {order.wait}</span>
          )}
        </div>
      </div>
      <div className={styles.ticketSection}>
        <span className={styles.label}>Customer</span>
        <strong>{order.customer}</strong>
        <p>
          {order.channel} · {outletName}
        </p>
      </div>
      <div className={styles.ticketSection}>
        <span className={styles.label}>Order items</span>
        <ul className={styles.lineItems}>
          {getVendorOrderItems(order).map((item, index) => (
            <li className={styles.lineItem} key={index}>
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>{naira(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.total}>
        <span>Grand total</span>
        <strong>{naira(order.price)}</strong>
      </div>
      {payment && (
        <p className={styles.payment} data-paid={payment.paid}>
          {payment.method && `${payment.method} · `}
          {payment.paid ? "Paid" : "Unpaid"}
        </p>
      )}
      {order.note && <p className={styles.note}>{order.note}</p>}
      {canAdvance && (
        <OrderAction
          key={`${workspaceId}/${order.ref}/${order.status}`}
          order={order}
          workspaceId={workspaceId}
          onFeedback={onFeedback}
          onConfirmedClose={onConfirmedClose}
          dashboard={dashboard}
        />
      )}
    </WorkspaceCard>
  );
}
