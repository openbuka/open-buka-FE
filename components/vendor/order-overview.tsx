import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { WorkspaceCard } from "@/components/workspace/records";
import {
  getVendorOrderTime,
  type VendorOrder,
  type VendorOrderStatus,
} from "@/lib/vendor-orders";
import styles from "./order-overview.module.css";

type OverviewProps = {
  orders: readonly VendorOrder[];
  openTicket: (ref: string) => void;
  open?: boolean;
};

const assetPath = "/images/vendor-order-overview";
const stageAssets: Record<VendorOrderStatus, string> = {
  New: "new",
  Preparing: "preparing",
  Ready: "ready",
  Completed: "ready",
};

function waitInSeconds(wait: string) {
  const minutes = Number(wait.match(/(\d+)m/)?.[1] ?? 0);
  const seconds = Number(wait.match(/(\d+)s/)?.[1] ?? 0);
  return minutes * 60 + seconds;
}

function placedTime(order: VendorOrder) {
  return getVendorOrderTime(order) ?? `${order.wait} ago`;
}

export function VendorOrderBanner({
  orders,
  openTicket,
  open = true,
}: OverviewProps) {
  const active = orders.filter((order) => order.status !== "Completed");
  const count = active.length;
  const oldest = active.length
    ? active.reduce((first, next) =>
        waitInSeconds(next.wait) > waitInSeconds(first.wait) ? next : first,
      )
    : undefined;

  return (
    <section className={styles.banner} aria-label="Live order desk">
      <div className={styles.summary}>
        <span className={styles.liveLabel} data-open={open}>
          {open ? "Live order desk" : "Outlet paused"}
        </span>
        <h2>
          {count === 0
            ? "No active orders"
            : count === 1
              ? "1 order needs attention"
              : `${count} orders need attention`}
        </h2>
        <p>
          {oldest
            ? `Oldest waiting ${oldest.wait}`
            : open
              ? "Incoming orders will appear here."
              : "New orders are paused for this outlet."}
        </p>
      </div>
      {count > 0 && (
        <div className={styles.snapshots}>
          {active.slice(0, 2).map((order) => {
            const stageLabel =
              order.status === "New" ? "Received" : order.status;
            return (
              <button
                key={order.ref}
                className={styles.snapshot}
                data-stage={order.status}
                type="button"
                onClick={() => openTicket(order.ref)}
                aria-label={`Review ticket ${order.ref}, ${stageLabel}`}
                aria-describedby={`banner-dish-${order.ref} banner-time-${order.ref}`}
              >
                <span className={styles.ticketHeader}>
                  <strong>{order.ref}</strong>
                  <span
                    className={styles.ticketTime}
                    id={`banner-time-${order.ref}`}
                  >
                    {placedTime(order)}
                  </span>
                </span>
                <span className={styles.dish} id={`banner-dish-${order.ref}`}>
                  {order.dish}
                </span>
                <span className={styles.ticketFooter}>
                  <span className={styles.bannerStage}>{stageLabel}</span>
                  <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function VendorQueue({ orders, openTicket }: OverviewProps) {
  const newCount = orders.filter((order) => order.status === "New").length;
  const recent = [
    ...orders.filter((order) => order.status !== "Completed"),
    ...orders.filter((order) => order.status === "Completed"),
  ].slice(0, 3);

  return (
    <WorkspaceCard asChild className={styles.queue}>
      <section aria-label="Live order queue">
        <header className={styles.queueHeader}>
          <span className={styles.queueIcon}>
            <Image
              src={`${assetPath}/queue.svg`}
              alt=""
              width={28}
              height={28}
            />
          </span>
          <h2>Live order queue</h2>
          <span className={styles.newCount}>{newCount} new</span>
        </header>
        {recent.length ? (
          <ul className={styles.queueList}>
            {recent.map((order) => {
              const stage = stageAssets[order.status];
              return (
                <li key={order.ref}>
                  <button
                    className={styles.queueTicket}
                    data-stage={order.status}
                    type="button"
                    aria-label={`Open ticket ${order.ref}`}
                    aria-describedby={`queue-details-${order.ref}`}
                    onClick={() => openTicket(order.ref)}
                  >
                    <Image
                      className={styles.dot}
                      src={`${assetPath}/${stage}-dot.svg`}
                      alt=""
                      width={10}
                      height={10}
                    />
                    <span
                      className={styles.details}
                      id={`queue-details-${order.ref}`}
                    >
                      <strong>{order.ref}</strong>
                      <span className={styles.description}>{order.dish}</span>
                      <span className={styles.queueStage}>
                        <Image
                          src={`${assetPath}/${stage}.svg`}
                          alt=""
                          width={14}
                          height={14}
                        />
                        {order.status}
                      </span>
                    </span>
                    <span className={styles.timestamp}>
                      {placedTime(order)}
                    </span>
                    <Image
                      className={styles.chevron}
                      src={`${assetPath}/chevron.svg`}
                      alt=""
                      width={9}
                      height={16}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.emptyQueue}>No tickets in the queue.</p>
        )}
        <Link className={styles.viewAll} href="/vendor/orders">
          View all orders <span aria-hidden="true">→</span>
        </Link>
      </section>
    </WorkspaceCard>
  );
}
