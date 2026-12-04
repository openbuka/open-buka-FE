"use client";

import { useId, useState } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import type { AnalyticsReport } from "@/lib/vendor-analytics";
import { orderStages } from "./order-status";
import styles from "./analytics-details.module.css";

type ReportProps = { report: AnalyticsReport };
const initialItemCount = 5;
const percent = new Intl.NumberFormat("en-NG", {
  style: "percent",
  maximumFractionDigits: 1,
});

function share(value: number, total: number) {
  return total > 0 ? percent.format(value / total) : "—";
}

function orderCount(count: number) {
  return `${count.toLocaleString("en-NG")} ${count === 1 ? "order" : "orders"}`;
}

export function AnalyticsChannels({ report }: ReportProps) {
  const { current, channels } = report;
  return (
    <WorkspaceCard className={styles.card}>
      <h3 className={styles.title}>Order channels</h3>
      <p className={styles.subtitle}>Share of order value</p>
      {current.orders === 0 ? (
        <p className={styles.empty}>No orders in this period.</p>
      ) : (
        <>
          <div className={styles.mixBar} aria-hidden="true">
            {channels
              .filter((entry) => entry.orderValue > 0)
              .map(({ channel, orderValue }) => (
                <i
                  key={channel}
                  data-channel={channel}
                  style={{ flexGrow: orderValue }}
                />
              ))}
          </div>
          <dl className={styles.breakdown}>
            {channels.map(({ channel, orderValue, orders }) => (
              <div className={styles.breakdownRow} key={channel}>
                <dt>
                  <span
                    className={styles.swatch}
                    aria-hidden="true"
                    data-channel={channel}
                  />
                  <span>
                    {channel}
                    <small>{orderCount(orders)}</small>
                  </span>
                </dt>
                <dd>
                  {naira(orderValue)}
                  <small>{share(orderValue, current.orderValue)}</small>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </WorkspaceCard>
  );
}

function MenuPerformance({ report }: ReportProps) {
  const [sort, setSort] = useState("orderValue");
  const [expanded, setExpanded] = useState(false);
  const tableId = useId();
  const ranked =
    sort === "quantity"
      ? [...report.items].sort(
          (a, b) =>
            b.quantity - a.quantity ||
            b.orderValue - a.orderValue ||
            a.name.localeCompare(b.name, "en-NG"),
        )
      : report.items;
  const visible = expanded ? ranked : ranked.slice(0, initialItemCount);

  return (
    <WorkspaceCard className={styles.menuCard}>
      <div className={styles.menuHeading}>
        <h3 className={styles.title}>Menu performance</h3>
        {ranked.length > 1 && (
          <NativeSelect
            size="sm"
            wrapperClassName={styles.sort}
            aria-label="Rank menu items by"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="orderValue">By order value</option>
            <option value="quantity">By units ordered</option>
          </NativeSelect>
        )}
      </div>
      {ranked.length === 0 ? (
        <p className={styles.menuEmpty}>No menu items in this period.</p>
      ) : (
        <>
          <div id={tableId} className={styles.menuTable}>
            <WorkspaceTable caption="Menu item performance">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Menu item</TableHead>
                  <TableHead
                    scope="col"
                    aria-sort={sort === "quantity" ? "descending" : undefined}
                  >
                    Units
                  </TableHead>
                  <TableHead
                    scope="col"
                    aria-sort={sort === "orderValue" ? "descending" : undefined}
                  >
                    Order value
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map(({ name, quantity, orderValue }, index) => (
                  <TableRow key={name}>
                    <TableHead scope="row">
                      <span className={styles.rankedName}>
                        <span aria-hidden="true" className={styles.rank}>
                          {index + 1}
                        </span>
                        {name}
                      </span>
                    </TableHead>
                    <TableCell>{quantity.toLocaleString("en-NG")}</TableCell>
                    <TableCell>{naira(orderValue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </WorkspaceTable>
          </div>
          {ranked.length > initialItemCount && (
            <div className={styles.tableFooter}>
              <span>
                {visible.length} of {ranked.length} items
              </span>
              <WorkspaceButton
                variant="quiet"
                aria-expanded={expanded}
                aria-controls={tableId}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? "Show fewer" : "View all items"}
              </WorkspaceButton>
            </div>
          )}
        </>
      )}
    </WorkspaceCard>
  );
}

function PaymentBreakdown({ report }: ReportProps) {
  const [group, setGroup] = useState("status");
  const { current } = report;
  const rows =
    group === "method"
      ? report.paymentMethods
          .filter((entry) => entry.orders > 0)
          .map(({ method, orders, orderValue }) => ({
            label: method === "Unspecified" ? "Method unrecorded" : method,
            orders,
            orderValue,
          }))
      : report.payments.map(({ status, orders, orderValue }) => ({
          label: status === "Unknown" ? "Unrecorded" : status,
          orders,
          orderValue,
        }));
  return (
    <WorkspaceCard className={styles.card}>
      <div className={styles.heading}>
        <h3 className={styles.title}>Payments</h3>
        {current.orders > 0 && (
          <NativeSelect
            size="sm"
            wrapperClassName={styles.sort}
            aria-label="Group payments by"
            value={group}
            onChange={(event) => setGroup(event.target.value)}
          >
            <option value="status">By status</option>
            <option value="method">Paid by method</option>
          </NativeSelect>
        )}
      </div>
      {current.orders === 0 ? (
        <p className={styles.empty}>No payments to report in this period.</p>
      ) : (
        <>
          <p className={styles.collection}>
            <strong>{share(current.collected, current.orderValue)}</strong>
            <span>of order value marked paid</span>
          </p>
          {rows.length ? (
            <dl className={styles.breakdown}>
              {rows.map(({ label, orders, orderValue }) => (
                <div className={styles.breakdownRow} key={label}>
                  <dt>
                    <span>{label}</span>
                  </dt>
                  <dd>
                    {naira(orderValue)}
                    <small>{orderCount(orders)}</small>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className={styles.empty}>
              No orders were marked paid in this period.
            </p>
          )}
        </>
      )}
    </WorkspaceCard>
  );
}

export function AnalyticsDetails({ report }: ReportProps) {
  return (
    <div className={styles.details}>
      <MenuPerformance report={report} />
      <PaymentBreakdown report={report} />
      <WorkspaceCard className={styles.fulfilment}>
        <h3 className={styles.title}>Order fulfilment</h3>
        <p className={styles.subtitle}>
          Current status of orders placed in this period
        </p>
        <dl className={styles.stages}>
          {report.statuses.map(({ status, orders, orderValue }) => (
            <div className={styles.stage} key={status}>
              <dt>
                <i aria-hidden="true" data-stage={status} />
                {orderStages[status].label}
              </dt>
              <dd>
                <strong>
                  {orders.toLocaleString("en-NG")}
                  <span className="sr-only">
                    {orders === 1 ? " order, " : " orders, "}
                  </span>
                </strong>
                <span>
                  {naira(orderValue)}
                  <span className="sr-only"> in order value</span>
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </WorkspaceCard>
    </div>
  );
}
