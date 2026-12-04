"use client";

import { useRef, useState } from "react";
import { Archive, Package, Pencil, Plus, RotateCcw, Store } from "lucide-react";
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
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import type { StockMovement, SupplyPartner } from "@/lib/vendor-supplies";
import {
  SupplierDialog,
  type SupplierDialogSelection,
} from "./suppliers-dialog";
import styles from "./suppliers.module.css";

const categories = [
  { key: "all", label: "All suppliers" },
  { key: "resale", label: "Resale food vendors" },
  { key: "supplier", label: "Kitchen suppliers" },
] as const;

type DirectoryCategory = (typeof categories)[number]["key"];

const deliveryDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  dateStyle: "medium",
});

export function VendorSuppliers({
  suppliers,
  workspaceId,
  outletName,
  movements,
}: {
  suppliers: SupplyPartner[];
  workspaceId: string;
  outletName: string;
  movements: StockMovement[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DirectoryCategory>("all");
  const [archived, setArchived] = useState(false);
  const [dialog, setDialog] = useState<SupplierDialogSelection | null>(null);
  const [message, setMessage] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = query.trim().toLowerCase();
  const deliveries = new Map<string, StockMovement[]>();
  for (const movement of movements) {
    if (!movement.partnerId || movement.kind !== "received") continue;
    const rows = deliveries.get(movement.partnerId);
    if (rows) rows.push(movement);
    else deliveries.set(movement.partnerId, [movement]);
  }
  const visible = suppliers
    .filter(
      (supplier) =>
        supplier.archived === archived &&
        (category === "all" || category === supplier.kind) &&
        [
          supplier.name,
          supplier.contactName,
          supplier.email,
          supplier.phone,
          supplier.notes,
        ].some((field) => field.toLowerCase().includes(search)),
    )
    .sort((left, right) => left.name.localeCompare(right.name, "en"));

  function openDialog(
    value: SupplierDialogSelection,
    button: HTMLButtonElement,
  ) {
    opener.current = button;
    setMessage("");
    setDialog(value);
  }

  function closeDialog(confirmation?: string) {
    if (confirmation) {
      setMessage(confirmation);
      if (dialog?.mode !== "archive") {
        setQuery("");
        setArchived(false);
        setCategory("all");
      }
    }
    setDialog(null);
    requestAnimationFrame(() => {
      (opener.current?.isConnected ? opener.current : heading.current)?.focus({
        preventScroll: true,
      });
    });
  }

  return (
    <section aria-labelledby="supplier-heading">
      <WorkspaceCard className={styles.directory}>
        <header className={styles.header}>
          <div>
            <h2 id="supplier-heading" tabIndex={-1} ref={heading}>
              Supplier directory
            </h2>
            <p>
              Prepared food for resale, ingredients and kitchen supplies for{" "}
              {outletName}.
            </p>
          </div>
          <WorkspaceButton
            variant="primary"
            onClick={(e) => openDialog({ mode: "add" }, e.currentTarget)}
          >
            <Plus size={16} aria-hidden="true" /> Add supplier
          </WorkspaceButton>
        </header>
        <div className={styles.filters} role="group" aria-label="Supplier type">
          {categories.map(({ key, label }) => (
            <WorkspaceButton
              key={key}
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
            >
              {label}
            </WorkspaceButton>
          ))}
        </div>
        <div className={styles.toolbar}>
          <SearchInput
            wrapperClassName={styles.search}
            aria-label="Search suppliers"
            placeholder="Search names or contact details"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={query ? () => setQuery("") : undefined}
          />
          <NativeSelect
            wrapperClassName={styles.statusFilter}
            aria-label="Supplier status"
            value={archived ? "archived" : "active"}
            onChange={(e) => setArchived(e.target.value === "archived")}
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </NativeSelect>
          <span className={styles.count} role="status">
            {visible.length} {visible.length === 1 ? "supplier" : "suppliers"}
          </span>
        </div>
        {visible.length ? (
          <WorkspaceTable caption={`Suppliers for ${outletName}`}>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Business</TableHead>
                <TableHead scope="col">Contact</TableHead>
                <TableHead scope="col">Supply details</TableHead>
                <TableHead scope="col" className={styles.actionHeading}>
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((supplier) => {
                const resale = supplier.kind === "resale";
                const Icon = resale ? Store : Package;
                const receipts = deliveries.get(supplier.id) ?? [];
                return (
                  <TableRow key={supplier.id}>
                    <TableHead scope="row">
                      <div className={styles.identity}>
                        <span className={styles.typeIcon} data-resale={resale}>
                          <Icon size={18} aria-hidden="true" />
                        </span>
                        <div>
                          <strong>{supplier.name}</strong>
                          <small>
                            {resale ? "Resale food vendor" : "Kitchen supplier"}
                          </small>
                        </div>
                      </div>
                    </TableHead>
                    <TableCell>
                      <div className={styles.contact}>
                        {supplier.contactName && (
                          <strong>{supplier.contactName}</strong>
                        )}
                        {supplier.phone && (
                          <a href={`tel:${supplier.phone}`}>{supplier.phone}</a>
                        )}
                        {supplier.email && (
                          <a href={`mailto:${supplier.email}`}>
                            {supplier.email}
                          </a>
                        )}
                        {!supplier.contactName &&
                          !supplier.email &&
                          !supplier.phone && <span>No contact details</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={styles.details}>
                        {supplier.notes && <p>{supplier.notes}</p>}
                        {receipts.length === 0 ? (
                          <span>No deliveries recorded</span>
                        ) : (
                          <details>
                            <summary>
                              {receipts.length}{" "}
                              {receipts.length === 1
                                ? "delivery"
                                : "deliveries"}
                            </summary>
                            <ul>
                              {receipts.map((row) => (
                                <li key={row.id}>
                                  <time dateTime={row.createdAt}>
                                    {deliveryDate.format(
                                      new Date(row.createdAt),
                                    )}
                                  </time>
                                  <span>
                                    {row.itemName} · {row.quantity} {row.unit}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={styles.actions}>
                        {archived ? (
                          <WorkspaceButton
                            variant="quiet"
                            aria-label={`Restore ${supplier.name}`}
                            title={`Restore ${supplier.name}`}
                            onClick={(e) =>
                              openDialog(
                                { mode: "restore", supplier },
                                e.currentTarget,
                              )
                            }
                          >
                            <RotateCcw size={15} aria-hidden="true" />
                            <span>Restore</span>
                          </WorkspaceButton>
                        ) : (
                          <>
                            <WorkspaceButton
                              variant="quiet"
                              title={`Edit ${supplier.name}`}
                              aria-label={`Edit ${supplier.name}`}
                              onClick={(e) =>
                                openDialog(
                                  { mode: "edit", supplier },
                                  e.currentTarget,
                                )
                              }
                            >
                              <Pencil size={15} aria-hidden="true" />
                              <span>Edit</span>
                            </WorkspaceButton>
                            <WorkspaceButton
                              variant="quiet"
                              title={`Archive ${supplier.name}`}
                              aria-label={`Archive ${supplier.name}`}
                              onClick={(e) =>
                                openDialog(
                                  { mode: "archive", supplier },
                                  e.currentTarget,
                                )
                              }
                            >
                              <Archive size={15} aria-hidden="true" />
                              <span>Archive</span>
                            </WorkspaceButton>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </WorkspaceTable>
        ) : (
          <div className={styles.empty}>
            <h3>
              {search || category !== "all"
                ? "No matching suppliers"
                : archived
                  ? "No archived suppliers"
                  : "No suppliers yet"}
            </h3>
            {search || category !== "all" ? (
              <WorkspaceButton
                variant="quiet"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
              >
                Clear filters
              </WorkspaceButton>
            ) : (
              !archived && (
                <p>
                  Add a business that supplies food, ingredients or equipment to
                  this outlet.
                </p>
              )
            )}
          </div>
        )}
      </WorkspaceCard>
      <p className={styles.message} role="status">
        {message}
      </p>
      {dialog && (
        <SupplierDialog
          selection={dialog}
          initialKind={category === "resale" ? "resale" : "supplier"}
          workspaceId={workspaceId}
          outletName={outletName}
          onClose={() => closeDialog()}
          onSaved={closeDialog}
        />
      )}
    </section>
  );
}
