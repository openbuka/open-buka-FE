"use client";

import { useRef, useState } from "react";
import {
  ArchiveX,
  ArrowLeftRight,
  Boxes,
  History,
  ListFilter,
  ListRestart,
  PackageMinus,
  Pencil,
  Plus,
} from "lucide-react";
import { Tabs } from "radix-ui";
import { SearchInput } from "@/components/ui/search-input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  StatusPill,
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceMetricCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import type { OutletSupplies, StockMovement } from "@/lib/vendor-supplies";
import {
  InventoryDialog,
  categoryLabels,
  movementLabels,
  type InventoryDialogState,
  type ReceivingPartner,
} from "./inventory-dialog";
import styles from "./inventory.module.css";

const quantityFormat = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 3,
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function stockStatus(onHand: number, reorderLevel: number) {
  if (onHand === 0) return "Out of stock";
  if (onHand <= reorderLevel) return "Low stock";
  return "In stock";
}

export function KitchenInventory({
  items,
  movements,
  partners,
  workspaceId,
  outletName,
}: Pick<OutletSupplies, "items" | "movements"> & {
  partners: ReceivingPartner[];
  workspaceId: string;
  outletName: string;
}) {
  const [view, setView] = useState("stock");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [movementType, setMovementType] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");
  const [message, setMessage] = useState("");
  const [dialog, setDialog] = useState<InventoryDialogState | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const search = query.trim().toLowerCase();
  const visibleItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search) &&
      (!category || item.kind === category) &&
      (!status || stockStatus(item.onHand, item.reorderLevel) === status),
  );

  function openDialog(next: InventoryDialogState, button: HTMLButtonElement) {
    setMessage("");
    opener.current = button;
    setDialog(next);
  }

  function closeDialog(confirmation?: string) {
    if (confirmation) {
      setMessage(confirmation);
      if (dialog?.mode === "add") {
        setView("stock");
        setCategory("");
        setQuery("");
        setStatus("");
      }
    }
    setDialog(null);
    requestAnimationFrame(() => {
      const target = opener.current?.isConnected
        ? opener.current
        : addButton.current;
      target?.focus({ preventScroll: true });
    });
  }

  return (
    <div className={styles.inventory}>
      <Tabs.Root className={styles.tabs} value={view} onValueChange={setView}>
        <div className={styles.topbar}>
          <Tabs.List className={styles.views} aria-label="Inventory views">
            <Tabs.Trigger value="stock">
              <Boxes size={16} aria-hidden="true" /> Stock on hand
            </Tabs.Trigger>
            <Tabs.Trigger value="history">
              <History size={16} aria-hidden="true" /> Movement history
            </Tabs.Trigger>
          </Tabs.List>
          <WorkspaceButton
            ref={addButton}
            variant="primary"
            onClick={(event) =>
              openDialog({ mode: "add" }, event.currentTarget)
            }
          >
            <Plus size={16} aria-hidden="true" /> Add stock item
          </WorkspaceButton>
        </div>
        <p role="status" className={styles.notice}>
          {message}
        </p>
        <Tabs.Content value="stock" className={styles.panel}>
          <div className={styles.metrics}>
            <WorkspaceMetricCard
              label="Stock items"
              value={items.length}
              icon={<Boxes size={17} />}
            />
            <WorkspaceMetricCard
              label="Low stock"
              value={
                items.filter(
                  (item) =>
                    stockStatus(item.onHand, item.reorderLevel) === "Low stock",
                ).length
              }
              icon={<PackageMinus size={17} />}
            />
            <WorkspaceMetricCard
              label="Out of stock"
              value={items.filter((item) => item.onHand === 0).length}
              icon={<ArchiveX size={17} />}
            />
          </div>
          <WorkspaceCard className={`${styles.card} ${styles.stockCard}`}>
            <header className={styles.header}>
              <h2>Stock register</h2>
            </header>
            {items.length > 0 && (
              <div className={styles.toolbar}>
                <SearchInput
                  wrapperClassName={styles.search}
                  aria-label="Search stock items"
                  placeholder="Search stock items"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onClear={query ? () => setQuery("") : undefined}
                />
                <NativeSelect
                  wrapperClassName={styles.filter}
                  aria-label="Filter by category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">All categories</option>
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </NativeSelect>
                <NativeSelect
                  wrapperClassName={styles.filter}
                  leadingIcon={<ListFilter size={15} />}
                  aria-label="Filter by stock status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">All stock levels</option>
                  {["In stock", "Low stock", "Out of stock"].map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </NativeSelect>
              </div>
            )}
            {visibleItems.length > 0 ? (
              <WorkspaceTable caption="Stock register">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Item</TableHead>
                    <TableHead scope="col" className={styles.quantityColumn}>
                      On hand
                    </TableHead>
                    <TableHead scope="col" className={styles.quantityColumn}>
                      Reorder level
                    </TableHead>
                    <TableHead scope="col">Status</TableHead>
                    <TableHead scope="col" className={styles.actionColumn}>
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleItems.map((item) => {
                    const level = stockStatus(item.onHand, item.reorderLevel);
                    return (
                      <TableRow key={item.id}>
                        <TableHead scope="row">
                          <strong>{item.name}</strong>
                          <span className={styles.meta}>
                            {categoryLabels[item.kind]}
                          </span>
                          <span className={styles.mobileQuantity}>
                            {quantityFormat.format(item.onHand)} {item.unit} on
                            hand
                            <br />
                            Reorder at{" "}
                            {quantityFormat.format(item.reorderLevel)}{" "}
                            {item.unit}
                          </span>
                        </TableHead>
                        <TableCell
                          className={`${styles.numeric} ${styles.quantityColumn}`}
                        >
                          {quantityFormat.format(item.onHand)} {item.unit}
                        </TableCell>
                        <TableCell
                          className={`${styles.numeric} ${styles.quantityColumn}`}
                        >
                          {quantityFormat.format(item.reorderLevel)} {item.unit}
                        </TableCell>
                        <TableCell>
                          <StatusPill
                            tone={
                              level === "In stock"
                                ? "success"
                                : level === "Low stock"
                                  ? "attention"
                                  : "critical"
                            }
                          >
                            {level}
                          </StatusPill>
                        </TableCell>
                        <TableCell>
                          <div className={styles.actions}>
                            <WorkspaceButton
                              aria-label={`Record movement for ${item.name}`}
                              title="Record movement"
                              onClick={(event) =>
                                openDialog(
                                  { mode: "movement", item },
                                  event.currentTarget,
                                )
                              }
                            >
                              <ArrowLeftRight size={14} aria-hidden="true" />
                              <span>Record movement</span>
                            </WorkspaceButton>
                            <WorkspaceButton
                              variant="quiet"
                              aria-label={`Edit ${item.name}`}
                              title="Edit stock item"
                              onClick={(event) =>
                                openDialog(
                                  { mode: "edit", item },
                                  event.currentTarget,
                                )
                              }
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </WorkspaceButton>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </WorkspaceTable>
            ) : (
              <div className={styles.empty}>
                <p>
                  {items.length
                    ? "No stock items match these filters."
                    : "No stock items have been registered for this outlet."}
                </p>
                {items.length > 0 && (
                  <WorkspaceButton
                    onClick={() => {
                      setQuery("");
                      setStatus("");
                      setCategory("");
                    }}
                  >
                    <ListRestart size={15} aria-hidden="true" /> Clear filters
                  </WorkspaceButton>
                )}
              </div>
            )}
          </WorkspaceCard>
        </Tabs.Content>
        <Tabs.Content value="history" className={styles.panel}>
          <WorkspaceCard className={styles.card}>
            <header className={styles.header}>
              <h2>Stock movements</h2>
            </header>
            {movements.length > 0 && (
              <div className={styles.toolbar}>
                <SearchInput
                  wrapperClassName={styles.search}
                  aria-label="Search movement history"
                  placeholder="Search items, suppliers or notes"
                  value={historyQuery}
                  onChange={(event) => setHistoryQuery(event.target.value)}
                  onClear={historyQuery ? () => setHistoryQuery("") : undefined}
                />
                <NativeSelect
                  wrapperClassName={styles.filter}
                  aria-label="Filter movement type"
                  value={movementType}
                  onChange={(event) => setMovementType(event.target.value)}
                >
                  <option value="">All movements</option>
                  {Object.entries(movementLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            <MovementHistory
              movements={movements}
              movementType={movementType}
              query={historyQuery}
            />
          </WorkspaceCard>
        </Tabs.Content>
      </Tabs.Root>
      {dialog && (
        <InventoryDialog
          dialog={dialog}
          partners={partners}
          hasMovements={
            dialog.mode !== "add" &&
            movements.some((entry) => entry.itemId === dialog.item.id)
          }
          workspaceId={workspaceId}
          outletName={outletName}
          onClose={() => closeDialog()}
          onSaved={closeDialog}
        />
      )}
    </div>
  );
}

function MovementHistory({
  movements,
  movementType,
  query,
}: {
  movements: StockMovement[];
  movementType: string;
  query: string;
}) {
  const search = query.trim().toLowerCase();
  const visible = movements.filter(
    (entry) =>
      (!movementType || entry.kind === movementType) &&
      [entry.itemName, entry.partnerName, entry.note].some((text) =>
        text?.toLowerCase().includes(search),
      ),
  );
  if (!visible.length) {
    return (
      <div className={styles.empty}>
        <p>
          {movements.length
            ? "No stock movements match these filters."
            : "Deliveries, kitchen usage, waste and resale stock sales will appear here."}
        </p>
      </div>
    );
  }
  return (
    <WorkspaceTable caption="Stock movement history">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Date &amp; time</TableHead>
          <TableHead scope="col">Item</TableHead>
          <TableHead scope="col">Movement</TableHead>
          <TableHead scope="col">Quantity</TableHead>
          <TableHead scope="col">Supplier</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {visible.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell>
              <time dateTime={entry.createdAt}>
                {timeFormat.format(new Date(entry.createdAt))}
              </time>
            </TableCell>
            <TableHead scope="row">
              <strong>{entry.itemName}</strong>
              {entry.note && <span className={styles.meta}>{entry.note}</span>}
            </TableHead>
            <TableCell>{movementLabels[entry.kind]}</TableCell>
            <TableCell className={styles.numeric}>
              {entry.kind === "received" || entry.kind === "opening"
                ? "+"
                : "−"}
              {quantityFormat.format(entry.quantity)} {entry.unit}
            </TableCell>
            <TableCell>{entry.partnerName ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </WorkspaceTable>
  );
}
