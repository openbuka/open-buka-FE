"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CookingPot, NotebookPen } from "lucide-react";
import { NativeSelect } from "@/components/ui/native-select";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WorkspaceCard, WorkspaceTable } from "@/components/workspace/records";
import { menuItemKey, type VendorMenuItem } from "@/lib/vendor-menu";
import { getVendorOrderItems, type VendorOrder } from "@/lib/vendor-orders";
import { useVendorWorkspaceControls } from "./workspace-shell";
import styles from "./kitchen-prep-list.module.css";

type PrepLine = {
  key: string;
  name: string;
  queued: number;
  preparing: number;
  refs: Set<string>;
};

function groupPrepByStation(
  orders: readonly VendorOrder[],
  menu: readonly VendorMenuItem[],
) {
  const byId = new Map(menu.map((item) => [item.id, item]));
  const byName = new Map(menu.map((item) => [menuItemKey(item.name), item]));
  const groups = new Map<string, Map<string, PrepLine>>();
  for (const order of orders) {
    if (order.status !== "New" && order.status !== "Preparing") continue;
    // Older combination tickets list components separately under the ordered dish.
    const combo = byName.get(menuItemKey(order.dish));
    for (const item of getVendorOrderItems(order)) {
      const nameKey = menuItemKey(item.name);
      const dish = item.menuItemId
        ? byId.get(item.menuItemId)
        : byName.get(nameKey);
      const station = dish?.station || combo?.station || "Unassigned station";
      let lines = groups.get(station);
      if (!lines) {
        lines = new Map();
        groups.set(station, lines);
      }
      const key = dish?.id ?? nameKey;
      const line = lines.get(key) ?? {
        key,
        name: item.name,
        queued: 0,
        preparing: 0,
        refs: new Set<string>(),
      };
      if (order.status === "New") line.queued += item.quantity;
      else line.preparing += item.quantity;
      line.refs.add(order.ref);
      lines.set(key, line);
    }
  }
  return Array.from(groups, ([station, lines]) => ({
    station,
    lines: Array.from(lines.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  })).sort((a, b) => a.station.localeCompare(b.station));
}

export function KitchenPrepList({
  orders,
  menu,
}: {
  orders: readonly VendorOrder[];
  menu: readonly VendorMenuItem[];
}) {
  const { openTicket } = useVendorWorkspaceControls();
  const [filter, setFilter] = useState("");
  const groups = useMemo(
    () => groupPrepByStation(orders, menu),
    [orders, menu],
  );
  const station = groups.some((group) => group.station === filter)
    ? filter
    : "";
  const visible = groups.filter(
    (group) => !station || group.station === station,
  );
  const visibleRefs = new Set<string>();
  let portions = 0;
  for (const group of visible) {
    for (const line of group.lines) {
      portions += line.queued + line.preparing;
      for (const ref of line.refs) visibleRefs.add(ref);
    }
  }
  const notes = orders.filter(
    (order) => visibleRefs.has(order.ref) && order.note,
  );
  function ticketLink(ref: string) {
    return (
      <button
        key={ref}
        type="button"
        className={styles.ticket}
        aria-label={`Open ticket ${ref}`}
        onClick={() => openTicket(ref)}
      >
        {ref}
        <ArrowUpRight size={12} aria-hidden="true" />
      </button>
    );
  }
  return (
    <section className={styles.prep} aria-label="Kitchen prep list">
      <div className={styles.header}>
        <div>
          <h2>Prep by station</h2>
          <p>
            {portions} {portions === 1 ? "portion" : "portions"} across{" "}
            {visibleRefs.size} open{" "}
            {visibleRefs.size === 1 ? "ticket" : "tickets"}
          </p>
        </div>
        {groups.length > 1 && (
          <NativeSelect
            aria-label="Filter prep by station"
            value={station}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">All stations</option>
            {groups.map((group) => (
              <option key={group.station}>{group.station}</option>
            ))}
          </NativeSelect>
        )}
      </div>
      {!groups.length && (
        <WorkspaceCard className={styles.empty}>
          <CookingPot size={24} strokeWidth={1.5} aria-hidden="true" />
          <h3>No dishes waiting for prep</h3>
          <p>Items from new and preparing orders appear here.</p>
        </WorkspaceCard>
      )}
      {!!groups.length && (
        <div className={styles.stations}>
          {visible.map((group) => (
            <WorkspaceCard key={group.station} className={styles.card}>
              <h3>
                <CookingPot size={17} aria-hidden="true" />
                {group.station}
              </h3>
              <WorkspaceTable caption={`${group.station} prep list`}>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Dish / tickets</TableHead>
                    <TableHead scope="col">In queue</TableHead>
                    <TableHead scope="col">Preparing</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.lines.map((line) => (
                    <TableRow key={line.key}>
                      <TableHead scope="row">
                        <span>{line.name}</span>
                        <div className={styles.links}>
                          {Array.from(line.refs, ticketLink)}
                        </div>
                      </TableHead>
                      <TableCell>{line.queued}</TableCell>
                      <TableCell>{line.preparing}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </WorkspaceTable>
            </WorkspaceCard>
          ))}
        </div>
      )}
      {notes.length > 0 && (
        <WorkspaceCard className={styles.notes}>
          <h3>
            <NotebookPen size={17} aria-hidden="true" />
            Order notes
          </h3>
          <ul>
            {notes.map((order) => (
              <li key={order.ref}>
                {ticketLink(order.ref)}
                <span>{order.note}</span>
              </li>
            ))}
          </ul>
        </WorkspaceCard>
      )}
    </section>
  );
}
