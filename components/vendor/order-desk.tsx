"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
} from "lucide-react";
import { SearchInput } from "@/components/ui/search-input";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DateControl } from "@/components/workspace/date-control";
import {
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import { formatCalendarDate } from "@/lib/calendar-date";
import type { VendorRole } from "@/lib/vendor-auth-types";
import type { OrderMenuItem } from "@/lib/vendor-menu";
import {
  canAdvanceVendorOrder,
  getVendorOrderDate,
  VENDOR_ORDER_STATUSES,
  type VendorOrder,
  type VendorOrderStatus,
} from "@/lib/vendor-orders";
import { CreateOrder } from "./create-order";
import { OrderReceipt, type OrderFeedback } from "./order-receipt";
import { orderStages, OrderStatus } from "./order-status";
import { useVendorWorkspaceControls } from "./workspace-shell";
import styles from "./order-desk.module.css";

type OrderDeskProps = {
  orders: readonly VendorOrder[];
  menuItems: readonly OrderMenuItem[];
  workspaceId: string;
  outletName: string;
  today: string;
  role: VendorRole;
  variant: "dashboard" | "orders";
  orderRef?: string;
};

const pageSize = 6;
const filters = ["All", ...VENDOR_ORDER_STATUSES] as const;
type OrderFilter = (typeof filters)[number];

function countByStage(orders: readonly VendorOrder[]) {
  const counts: Record<VendorOrderStatus, number> = {
    New: 0,
    Preparing: 0,
    Ready: 0,
    Completed: 0,
  };
  for (const order of orders) counts[order.status]++;
  return counts;
}

function dateLabel(date: string, today: string) {
  const fullDate = formatCalendarDate(date);
  return date === today
    ? `Today · ${fullDate.split(" ").slice(0, 2).join(" ")}`
    : fullDate;
}

export function VendorOrderDesk(props: OrderDeskProps) {
  const { ticketRequest } = useVendorWorkspaceControls();
  const orderRef = props.orders.find(({ ref }) => ref === props.orderRef)?.ref;
  return (
    <OrderDeskContents
      key={JSON.stringify([props.workspaceId, orderRef, ticketRequest])}
      {...props}
      orderRef={orderRef}
    />
  );
}

function OrderDeskContents({
  orders,
  menuItems,
  workspaceId,
  outletName,
  today,
  role,
  variant,
  orderRef,
}: OrderDeskProps) {
  const [selectedRef, onSelect] = useState<string | undefined>(orderRef);
  const dashboard = variant === "dashboard";
  const [date, setDate] = useState(() => {
    const initial = orders.find((order) => order.ref === selectedRef);
    return initial ? getVendorOrderDate(initial, today) : today;
  });
  const [filter, setFilter] = useState<OrderFilter>("All");
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<OrderFeedback>({});
  const detail = useRef<HTMLHeadingElement>(null);
  const listHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!orderRef) return;
    const frame = requestAnimationFrame(() => detail.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [orderRef]);
  const dateId = useId();
  const dayOrders = orders.filter(
    (order) =>
      (dashboard && order.status !== "Completed") ||
      getVendorOrderDate(order, today) === (dashboard ? today : date),
  );
  const [page, setPage] = useState(() =>
    Math.max(
      0,
      Math.floor(
        dayOrders.findIndex((order) => order.ref === selectedRef) / pageSize,
      ),
    ),
  );
  const counts = countByStage(dayOrders);
  const search = query.trim().toLowerCase();
  const matches = search
    ? dayOrders.filter((order) =>
        [
          order.ref,
          order.customer,
          order.dish,
          order.channel,
          ...(order.items ?? []).map((item) => item.name),
        ].some((value) => value.toLowerCase().includes(search)),
      )
    : dayOrders;
  const filterCounts = search ? countByStage(matches) : counts;
  const filtered = dashboard
    ? dayOrders.filter((order) => order.status !== "Completed")
    : matches.filter((order) => filter === "All" || order.status === filter);
  const lastPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);
  const start = currentPage * pageSize;
  const rows = dashboard ? filtered : filtered.slice(start, start + pageSize);
  const selected = rows.find((order) => order.ref === selectedRef) ?? rows[0];

  function selectOrder(ref: string) {
    onSelect(ref);
    setFeedback({});
    requestAnimationFrame(() => detail.current?.focus());
  }
  function resetPage() {
    setPage(0);
    setFeedback({});
  }
  function changeQuery(value: string) {
    setQuery(value);
    resetPage();
  }
  function clearFilters() {
    setQuery("");
    setFilter("All");
    resetPage();
  }

  return (
    <section className={styles.desk} aria-label="Outlet orders">
      {!dashboard && (
        <header className={styles.intro}>
          <div>
            <span className={styles.eyebrow}>Order management</span>
            <h2>
              {date === today
                ? "Today’s orders"
                : `Orders for ${formatCalendarDate(date)}`}
            </h2>
            <p>Track every order from arrival to hand-off.</p>
          </div>
          <CreateOrder
            workspaceId={workspaceId}
            menuItems={menuItems}
            role={role}
            onCreated={(ref) => {
              setDate(today);
              clearFilters();
              selectOrder(ref);
            }}
          />
        </header>
      )}
      <ul className={styles.summary} aria-label="Service queue summary">
        {VENDOR_ORDER_STATUSES.map((status) => (
          <li key={status} data-stage={status}>
            <WorkspaceCard className={styles.metric}>
              <span>{dashboard ? status : orderStages[status].label}</span>
              <div>
                <strong>{counts[status]}</strong>
                <small>
                  {status === "Completed" && (dashboard || date === today)
                    ? "Completed today"
                    : orderStages[status].description}
                </small>
              </div>
            </WorkspaceCard>
          </li>
        ))}
      </ul>
      {!dashboard && (
        <div className={styles.toolbar}>
          <SearchInput
            wrapperClassName={styles.search}
            aria-label="Search orders"
            placeholder="Search order ID or customer"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            onClear={query ? () => changeQuery("") : undefined}
          />
          <div
            className={styles.segments}
            role="group"
            aria-label="Filter orders by status"
          >
            {filters.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={filter === status}
                onClick={() => {
                  setFilter(status);
                  resetPage();
                }}
              >
                {status === "All" ? "All" : orderStages[status].label}{" "}
                <span>
                  {status === "All" ? matches.length : filterCounts[status]}
                </span>
              </button>
            ))}
          </div>
          <div className={`ob-field-control ${styles.date}`}>
            <label className="sr-only" id={`${dateId}-label`} htmlFor={dateId}>
              Order date
            </label>
            <DateControl
              id={dateId}
              label="Order date"
              value={date}
              today={today}
              max={today}
              formatValue={(value) => dateLabel(value, today)}
              onValueChange={(value) => {
                setDate(value || today);
                resetPage();
              }}
              required
            />
          </div>
        </div>
      )}
      <div className={styles.panels}>
        <WorkspaceCard className={styles.list}>
          <div className={styles.listHeading}>
            <h2 ref={listHeading} tabIndex={-1}>
              {dashboard ? "Service queue" : "Orders"}
            </h2>
            <span>
              {filtered.length}{" "}
              {dashboard
                ? filtered.length === 1
                  ? "order"
                  : "orders"
                : "total"}
            </span>
          </div>
          {rows.length > 0 ? (
            <WorkspaceTable
              caption={dashboard ? "Active outlet orders" : "Outlet orders"}
            >
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Order / Customer</TableHead>
                  <TableHead className={styles.channel} scope="col">
                    Type
                  </TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead className={styles.amount} scope="col">
                    Amount
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((order) => (
                  <TableRow
                    key={order.ref}
                    className={styles.row}
                    data-selected={order.ref === selected?.ref}
                  >
                    <TableHead scope="row">
                      <button
                        type="button"
                        className={styles.ticketLink}
                        aria-label={`Open ticket ${order.ref}`}
                        aria-pressed={order.ref === selected?.ref}
                        onClick={() => selectOrder(order.ref)}
                      >
                        {order.ref}
                      </button>
                      <small>{order.customer}</small>
                    </TableHead>
                    <TableCell className={styles.channel}>
                      {order.channel}
                    </TableCell>
                    <TableCell>
                      <OrderStatus
                        status={order.status}
                        dashboard={dashboard}
                      />
                    </TableCell>
                    <TableCell className={styles.amount}>
                      {naira(order.price)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </WorkspaceTable>
          ) : (
            <div className={styles.empty}>
              <ClipboardList size={25} strokeWidth={1.5} aria-hidden="true" />
              <strong>
                {dashboard
                  ? "No active orders"
                  : dayOrders.length
                    ? "No matching orders"
                    : "No orders for this date"}
              </strong>
              <p>
                {dashboard || (!dayOrders.length && date === today)
                  ? "Incoming orders will appear here."
                  : dayOrders.length
                    ? "Try another search or status."
                    : "Choose another date to see orders."}
              </p>
              {!dashboard && (query || filter !== "All") && (
                <WorkspaceButton onClick={clearFilters}>
                  Clear filters
                </WorkspaceButton>
              )}
            </div>
          )}
          {dashboard ? (
            <Link className={styles.allOrders} href="/vendor/orders">
              View all orders <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            filtered.length > 0 && (
              <div className={styles.listFooter}>
                <span>
                  Showing{" "}
                  {currentPage
                    ? `${start + 1}–${start + rows.length}`
                    : rows.length}{" "}
                  of {filtered.length}{" "}
                  {filtered.length === 1 ? "order" : "orders"}
                </span>
                {lastPage > 0 && (
                  <div className={styles.paging}>
                    <WorkspaceButton
                      aria-label="Previous page"
                      disabled={currentPage === 0}
                      onClick={() => {
                        setPage(currentPage - 1);
                        setFeedback({});
                      }}
                    >
                      <ChevronLeft size={16} />
                    </WorkspaceButton>
                    <WorkspaceButton
                      aria-label="Next page"
                      disabled={currentPage === lastPage}
                      onClick={() => {
                        setPage(currentPage + 1);
                        setFeedback({});
                      }}
                    >
                      <ChevronRight size={16} />
                    </WorkspaceButton>
                  </div>
                )}
              </div>
            )
          )}
        </WorkspaceCard>
        {selected && (
          <OrderReceipt
            order={selected}
            outletName={outletName}
            workspaceId={workspaceId}
            dashboard={dashboard}
            canAdvance={canAdvanceVendorOrder(role, selected.status)}
            headingRef={detail}
            onFeedback={setFeedback}
            onConfirmedClose={() =>
              (detail.current ?? listHeading.current)?.focus()
            }
          />
        )}
      </div>
      <p
        role="status"
        aria-atomic="true"
        className={styles.feedback}
        data-error={Boolean(feedback.error)}
      >
        {feedback.error || feedback.message}
      </p>
    </section>
  );
}
