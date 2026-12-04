"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePause,
  CookingPot,
  Layers3,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Utensils,
} from "lucide-react";
import { NativeSelect } from "@/components/ui/native-select";
import { SearchInput } from "@/components/ui/search-input";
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
  WorkspaceTable,
} from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import type { VendorRole } from "@/lib/vendor-auth-types";
import {
  canManageMenu,
  canOperateMenu,
  menuAvailability,
  type VendorMenuItem,
} from "@/lib/vendor-menu";
import { MenuDishDialog, type MenuDialogMode } from "./menu-dialogs";
import styles from "./menu-manager.module.css";

const pageSize = 8;
const lowPortionThreshold = 5;
const availabilityTone = {
  Available: "success",
  Paused: "neutral",
  "Sold out": "attention",
  Archived: "neutral",
} as const;

function isRunningLow(item: VendorMenuItem) {
  return (
    menuAvailability(item) === "Available" &&
    item.portions !== null &&
    item.portions <= lowPortionThreshold
  );
}

type ServiceFilter = "current" | "available" | "low" | "off" | "archived";
type OpenDialog = { mode: MenuDialogMode; item?: VendorMenuItem };

function matchesService(item: VendorMenuItem, filter: ServiceFilter) {
  const state = menuAvailability(item);
  switch (filter) {
    case "archived":
      return state === "Archived";
    case "available":
      return state === "Available";
    case "low":
      return isRunningLow(item);
    case "off":
      return state === "Paused" || state === "Sold out";
    case "current":
      return state !== "Archived";
  }
}

function prepTime(item: VendorMenuItem) {
  return item.prepMinutes === null ? "Time not set" : `${item.prepMinutes} min`;
}

function portionLabel(item: VendorMenuItem) {
  return item.portions === null
    ? "Portions untracked"
    : `${item.portions} ${item.portions === 1 ? "portion" : "portions"} left`;
}

export function VendorMenuManager({
  items,
  role,
  outletName,
  workspaceId,
  prepList,
}: {
  items: VendorMenuItem[];
  role: VendorRole;
  outletName: string;
  workspaceId: string;
  prepList?: ReactNode;
}) {
  const [view, setView] = useState<"catalogue" | "prep">("catalogue");
  const [service, setService] = useState<ServiceFilter>("current");
  const [category, setCategory] = useState("");
  const [station, setStation] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const manage = canManageMenu(role);
  const operate = canOperateMenu(role);
  const current = items.filter((item) => item.status !== "archived");
  const archiveCount = items.length - current.length;
  const showingArchive = service === "archived";
  const catalogue = showingArchive
    ? items.filter((item) => item.status === "archived")
    : current;
  const categories = [
    ...new Set(catalogue.map((item) => item.category).filter(Boolean)),
  ].sort();
  const stations = [
    ...new Set(catalogue.map((item) => item.station).filter(Boolean)),
  ].sort();
  const available = current.filter(
    (item) => menuAvailability(item) === "Available",
  ).length;
  const soldOut = current.filter(
    (item) => menuAvailability(item) === "Sold out",
  ).length;
  const paused = current.filter(
    (item) => menuAvailability(item) === "Paused",
  ).length;
  const word = query.trim().toLowerCase();
  const rows = catalogue.filter(
    (item) =>
      matchesService(item, service) &&
      (!category || category === item.category) &&
      (!station || station === item.station) &&
      (!word ||
        [item.name, item.category, item.ingredients, item.station].some(
          (field) => field.toLowerCase().includes(word),
        )),
  );
  const index = Math.max(
    0,
    rows.findIndex((item) => item.id === selectedId),
  );
  const selected = rows[index];
  const pageStart = Math.floor(index / pageSize) * pageSize;
  const pageRows = rows.slice(pageStart, pageStart + pageSize);
  const summary = [
    { key: "current", label: "On menu", count: current.length, icon: BookOpen },
    { key: "available", label: "Available", count: available, icon: Check },
    {
      key: "low",
      label: "Running low",
      count: current.filter(isRunningLow).length,
      icon: Layers3,
      hint: `${lowPortionThreshold} portions or fewer`,
    },
    {
      key: "off",
      label: "Off sale",
      count: soldOut + paused,
      icon: CirclePause,
      hint: `${soldOut} sold out · ${paused} paused`,
    },
  ] as const;
  const hasFilters = Boolean(
    word || category || station || (service !== "current" && !showingArchive),
  );

  function resetFilters(next: ServiceFilter = "current") {
    setQuery("");
    setCategory("");
    setStation("");
    setService(next);
    setSelectedId("");
  }

  function openDialog(
    mode: MenuDialogMode,
    button: HTMLButtonElement,
    item?: VendorMenuItem,
  ) {
    opener.current = button;
    setMessage("");
    setDialog({ mode, item });
  }

  function closeDialog(feedback?: string, id?: string) {
    if (feedback) {
      setMessage(feedback);
      if (
        dialog?.mode === "add" ||
        dialog?.mode === "edit" ||
        dialog?.mode === "restore"
      ) {
        resetFilters();
        if (id) setSelectedId(id);
      }
    }
    setDialog(null);
    requestAnimationFrame(() => {
      const target =
        opener.current?.isConnected && !(feedback && dialog?.mode === "archive")
          ? opener.current
          : heading.current;
      target?.focus({ preventScroll: true });
    });
  }

  function inspect(item: VendorMenuItem) {
    setSelectedId(item.id);
    requestAnimationFrame(() => detailHeading.current?.focus());
  }

  return (
    <section className={styles.manager} aria-label="Menu management">
      <div className={styles.topbar}>
        {prepList ? (
          <div role="group" aria-label="Menu views" className={styles.views}>
            <button
              type="button"
              aria-pressed={view === "catalogue"}
              onClick={() => setView("catalogue")}
            >
              <BookOpen size={16} aria-hidden="true" /> Menu catalogue
            </button>
            <button
              type="button"
              aria-pressed={view === "prep"}
              onClick={() => setView("prep")}
            >
              <CookingPot size={16} aria-hidden="true" /> Kitchen prep
            </button>
          </div>
        ) : (
          <h2 className={styles.title}>Menu catalogue</h2>
        )}
        {view === "catalogue" && manage && (
          <WorkspaceButton
            variant="primary"
            onClick={(event) => openDialog("add", event.currentTarget)}
          >
            <Plus size={16} aria-hidden="true" /> Add dish
          </WorkspaceButton>
        )}
      </div>
      {view === "prep" && prepList ? (
        prepList
      ) : (
        <>
          <div
            className={styles.summary}
            role="group"
            aria-label="Filter by service availability"
          >
            {summary.map(({ key, label, count, icon: Icon, ...rest }) => (
              <button
                key={key}
                type="button"
                data-kind={key}
                aria-pressed={service === key}
                title={"hint" in rest ? rest.hint : undefined}
                onClick={() => {
                  if (showingArchive) resetFilters(key);
                  else {
                    setService(key);
                    setSelectedId("");
                  }
                }}
              >
                <span className={styles.statLabel}>
                  <Icon size={15} aria-hidden="true" /> {label}
                </span>
                <strong>{count}</strong>
                {"hint" in rest && <small>{rest.hint}</small>}
              </button>
            ))}
          </div>
          <div className={styles.toolbar}>
            <SearchInput
              wrapperClassName={styles.search}
              aria-label="Search menu items"
              placeholder="Search dishes or ingredients"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelectedId("");
              }}
              onClear={query ? () => setQuery("") : undefined}
            />
            <NativeSelect
              aria-label="Filter by category"
              wrapperClassName={styles.filter}
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setSelectedId("");
              }}
            >
              <option value="">All categories</option>
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Filter by kitchen station"
              wrapperClassName={styles.filter}
              value={station}
              onChange={(event) => {
                setStation(event.target.value);
                setSelectedId("");
              }}
            >
              <option value="">All stations</option>
              {stations.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </NativeSelect>
          </div>
          <p className={styles.feedback} role="status">
            {message}
          </p>
          <div className={styles.layout} data-empty={!selected}>
            <WorkspaceCard className={styles.list}>
              <div className={styles.listHeader}>
                <h2 className={styles.title} ref={heading} tabIndex={-1}>
                  {showingArchive ? "Archived dishes" : "Menu items"}
                </h2>
                <span role="status">
                  {rows.length} {rows.length === 1 ? "dish" : "dishes"}
                </span>
                {(manage || archiveCount > 0) && (
                  <WorkspaceButton
                    variant="quiet"
                    className={styles.archive}
                    aria-pressed={showingArchive}
                    onClick={() =>
                      resetFilters(showingArchive ? "current" : "archived")
                    }
                  >
                    <Archive size={15} aria-hidden="true" /> Archived (
                    {archiveCount})
                  </WorkspaceButton>
                )}
              </div>
              {selected ? (
                <>
                  <WorkspaceTable
                    caption={
                      showingArchive ? "Archived menu items" : "Menu items"
                    }
                  >
                    <TableHeader>
                      <TableRow>
                        <TableHead scope="col">Dish</TableHead>
                        <TableHead scope="col" className={styles.stationColumn}>
                          Kitchen
                        </TableHead>
                        <TableHead scope="col" className={styles.priceColumn}>
                          Price
                        </TableHead>
                        <TableHead scope="col">Service</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pageRows.map((item) => {
                        const status = menuAvailability(item);
                        return (
                          <TableRow
                            key={item.id}
                            data-selected={item.id === selected.id}
                          >
                            <TableHead scope="row">
                              {item.photo && (
                                <Image
                                  className={styles.thumb}
                                  src={item.photo}
                                  alt=""
                                  width={42}
                                  height={42}
                                  unoptimized
                                />
                              )}
                              <button
                                type="button"
                                className={styles.dishName}
                                id={`menu-row-${item.id}`}
                                aria-controls="vendor-menu-sheet"
                                aria-pressed={selected.id === item.id}
                                aria-label={`View ${item.name}`}
                                onClick={() => inspect(item)}
                              >
                                {item.name}
                                <ChevronRight size={13} aria-hidden="true" />
                              </button>
                              <span className={styles.meta}>
                                {item.category}
                              </span>
                              <span className={styles.mobilePrice}>
                                {naira(item.price)}
                              </span>
                            </TableHead>
                            <TableCell className={styles.stationColumn}>
                              {item.station || "Unassigned"}
                              <span className={styles.meta}>
                                {prepTime(item)}
                              </span>
                            </TableCell>
                            <TableCell className={styles.priceColumn}>
                              {naira(item.price)}
                            </TableCell>
                            <TableCell>
                              <StatusPill tone={availabilityTone[status]}>
                                {status}
                              </StatusPill>
                              <span
                                className={styles.meta}
                                data-low={isRunningLow(item)}
                              >
                                {portionLabel(item)}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </WorkspaceTable>
                  {rows.length > pageSize && (
                    <div className={styles.pagination}>
                      <span>
                        {pageStart + 1}–{pageStart + pageRows.length} of{" "}
                        {rows.length}
                      </span>
                      <div>
                        <WorkspaceButton
                          aria-label="Previous menu page"
                          disabled={pageStart === 0}
                          onClick={() =>
                            setSelectedId(rows[pageStart - pageSize].id)
                          }
                        >
                          <ChevronLeft size={16} aria-hidden="true" />
                        </WorkspaceButton>
                        <WorkspaceButton
                          aria-label="Next menu page"
                          disabled={pageStart + pageSize >= rows.length}
                          onClick={() =>
                            setSelectedId(rows[pageStart + pageSize].id)
                          }
                        >
                          <ChevronRight size={16} aria-hidden="true" />
                        </WorkspaceButton>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className={styles.empty}>
                  <Utensils size={25} strokeWidth={1.5} aria-hidden="true" />
                  <strong>
                    {hasFilters
                      ? "No matching dishes"
                      : showingArchive
                        ? "No archived dishes"
                        : "No menu items yet"}
                  </strong>
                  {hasFilters ? (
                    <WorkspaceButton
                      onClick={() =>
                        resetFilters(showingArchive ? "archived" : "current")
                      }
                    >
                      Clear filters
                    </WorkspaceButton>
                  ) : (
                    <p>
                      {showingArchive
                        ? "Dishes you archive will appear here."
                        : manage
                          ? "Add your first dish to make it available to the order desk."
                          : "The catalogue team can add dishes for this outlet."}
                    </p>
                  )}
                </div>
              )}
            </WorkspaceCard>
            {selected && (
              <WorkspaceCard
                id="vendor-menu-sheet"
                className={styles.sheet}
                role="region"
                aria-label="Dish details"
              >
                <div className={styles.sheetTop}>
                  <div className={styles.sheetCategory}>
                    <span>
                      <BookOpen size={15} aria-hidden="true" /> Kitchen sheet
                    </span>
                    <StatusPill
                      tone={availabilityTone[menuAvailability(selected)]}
                    >
                      {menuAvailability(selected)}
                    </StatusPill>
                  </div>
                  <h3 ref={detailHeading} tabIndex={-1}>
                    {selected.name}
                  </h3>
                  {selected.photo && (
                    <Image
                      className={styles.dishPhoto}
                      src={selected.photo}
                      alt={selected.name}
                      width={480}
                      height={288}
                      unoptimized
                    />
                  )}
                  {selected.description && <p>{selected.description}</p>}
                </div>
                <dl className={styles.facts}>
                  <div>
                    <dt>Kitchen station</dt>
                    <dd>{selected.station || "Unassigned"}</dd>
                  </div>
                  <div>
                    <dt>Prep time</dt>
                    <dd>
                      {selected.prepMinutes === null
                        ? "Not recorded"
                        : prepTime(selected)}
                    </dd>
                  </div>
                  <div>
                    <dt>Portions left</dt>
                    <dd>{selected.portions ?? "Untracked"}</dd>
                  </div>
                  <div>
                    <dt>Price</dt>
                    <dd>{naira(selected.price)}</dd>
                  </div>
                </dl>
                <div className={styles.sheetActions}>
                  {operate && selected.status !== "archived" && (
                    <WorkspaceButton
                      onClick={(event) =>
                        openDialog("service", event.currentTarget, selected)
                      }
                    >
                      <SlidersHorizontal size={15} aria-hidden="true" /> Update
                      service
                    </WorkspaceButton>
                  )}
                  {manage && selected.status !== "archived" && (
                    <WorkspaceButton
                      variant="quiet"
                      onClick={(event) =>
                        openDialog("edit", event.currentTarget, selected)
                      }
                    >
                      <Pencil size={14} aria-hidden="true" /> Edit dish
                    </WorkspaceButton>
                  )}
                  {manage && selected.status === "archived" && (
                    <WorkspaceButton
                      onClick={(event) =>
                        openDialog("restore", event.currentTarget, selected)
                      }
                    >
                      <RotateCcw size={15} aria-hidden="true" /> Restore dish
                    </WorkspaceButton>
                  )}
                </div>
                <dl className={styles.recipe}>
                  <div>
                    <dt>Ingredients</dt>
                    <dd>{selected.ingredients || "Not recorded"}</dd>
                  </div>
                  <div>
                    <dt>Allergens</dt>
                    <dd>{selected.allergens || "Not recorded"}</dd>
                  </div>
                  <div>
                    <dt>Prep notes</dt>
                    <dd>{selected.prepNotes || "Not recorded"}</dd>
                  </div>
                </dl>
                <div className={styles.sheetFooter}>
                  <WorkspaceButton
                    variant="quiet"
                    className={styles.back}
                    onClick={() =>
                      document
                        .getElementById(`menu-row-${selected.id}`)
                        ?.focus()
                    }
                  >
                    <ArrowLeft size={14} aria-hidden="true" /> Back to dishes
                  </WorkspaceButton>
                  {manage && selected.status !== "archived" && (
                    <WorkspaceButton
                      variant="quiet"
                      onClick={(event) =>
                        openDialog("archive", event.currentTarget, selected)
                      }
                    >
                      <Archive size={14} aria-hidden="true" /> Archive dish
                    </WorkspaceButton>
                  )}
                </div>
              </WorkspaceCard>
            )}
          </div>
        </>
      )}
      {dialog && (
        <MenuDishDialog
          key={`${dialog.mode}-${dialog.item?.id ?? "new"}`}
          mode={dialog.mode}
          item={dialog.item}
          workspaceId={workspaceId}
          outletName={outletName}
          categories={[
            ...new Set(current.map((item) => item.category).filter(Boolean)),
          ].sort()}
          onClose={() => closeDialog()}
          onSaved={closeDialog}
        />
      )}
    </section>
  );
}
