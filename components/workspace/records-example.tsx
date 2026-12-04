"use client";

import { Fragment, useId, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ClipboardList,
  Clock3,
  Wallet,
  BadgeCheck,
  X,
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
import { naira } from "@/data/catalog";
import {
  LifecycleCell,
  StatusPill,
  WorkspaceButton,
  WorkspaceCallout,
  WorkspaceCard,
  WorkspaceMetricCard,
  WorkspaceTable,
  type WorkspaceRole,
  type StatusTone,
  type LifecycleTone,
} from "./records";

type QueueRecord = {
  id: string;
  name: string;
  counterpart: string;
  step: number;
  status: string;
  tone: StatusTone;
  value: number | string;
  note: string;
};
type Queue = {
  title: string;
  subject: string;
  counterpart: string;
  lifecycle: string;
  value: string;
  stages: string[];
  stageTones: LifecycleTone[];
  notice: string;
  attention: string;
  records: QueueRecord[];
};

// Fixture records used by the workspace component preview.
const queues: Record<WorkspaceRole, Queue> = {
  vendor: {
    title: "Order queue",
    subject: "Order",
    counterpart: "Customer",
    lifecycle: "Fulfilment",
    value: "Total",
    stages: ["Received", "Preparing", "Ready", "Collected"],
    stageTones: ["blue", "orange", "amber", "green"],
    notice: "One order is ready for collection.",
    attention: "Awaiting pickup",
    records: [
      {
        id: "OB-1048",
        name: "Smoky party jollof",
        counterpart: "Nneka Obi",
        step: 0,
        status: "Paid",
        tone: "success",
        value: 6800,
        note: "Two portions, extra plantain. Customer will collect at the kitchen.",
      },
      {
        id: "OB-1047",
        name: "Ofada rice & stew",
        counterpart: "Tunde Bello",
        step: 1,
        status: "Paid",
        tone: "success",
        value: 4200,
        note: "One portion. Pack the ayamase separately for delivery.",
      },
      {
        id: "OB-1046",
        name: "Grilled chicken bowl",
        counterpart: "Ada Eze",
        step: 2,
        status: "Awaiting pickup",
        tone: "attention",
        value: 5400,
        note: "Packed for collection at the counter. Confirm the order reference at handover.",
      },
    ],
  },
  admin: {
    title: "Vendor applications",
    subject: "Application",
    counterpart: "Location",
    lifecycle: "Review stage",
    value: "Submitted",
    stages: ["Submitted", "In review", "Decision"],
    stageTones: ["neutral", "amber", "green"],
    notice: "One application needs a document check.",
    attention: "Needs review",
    records: [
      {
        id: "VA-0218",
        name: "Zobo Social",
        counterpart: "Garki, Abuja",
        step: 0,
        status: "New",
        tone: "info",
        value: "03 Dec",
        note: "Drinks supplier applying to list small-batch zobo and ginger drinks.",
      },
      {
        id: "VA-0217",
        name: "Crumb & Butter",
        counterpart: "Jabi, Abuja",
        step: 1,
        status: "Needs review",
        tone: "attention",
        value: "02 Dec",
        note: "Verify the bakery address on the submitted premises document before approving the listing.",
      },
      {
        id: "VA-0216",
        name: "Aisha’s Table",
        counterpart: "Maitama, Abuja",
        step: 2,
        status: "Approved",
        tone: "success",
        value: "01 Dec",
        note: "Business profile and ownership checks completed. The kitchen can publish its menu.",
      },
    ],
  },
  foodie: {
    title: "My orders",
    subject: "Order",
    counterpart: "Kitchen",
    lifecycle: "Order progress",
    value: "Total",
    stages: ["Confirmed", "Preparing", "Ready", "Completed"],
    stageTones: ["blue", "orange", "amber", "green"],
    notice: "Your lunch is ready to pick up.",
    attention: "Ready for pickup",
    records: [
      {
        id: "OB-1046",
        name: "Grilled chicken bowl",
        counterpart: "The Green Bowl",
        step: 2,
        status: "Ready for pickup",
        tone: "attention",
        value: 5400,
        note: "Collect at the kitchen counter in Jabi. Give your order reference OB-1046 when you arrive.",
      },
      {
        id: "OB-1034",
        name: "Smoky party jollof",
        counterpart: "Mama T’s Kitchen",
        step: 3,
        status: "Collected",
        tone: "success",
        value: 3400,
        note: "One portion of jollof with plantain, collected from the kitchen.",
      },
      {
        id: "OB-1029",
        name: "Suya platter",
        counterpart: "The Suya Yard",
        step: 3,
        status: "Delivered",
        tone: "success",
        value: 6600,
        note: "One platter and one drink. Delivery was completed at the requested address.",
      },
    ],
  },
  supplier: {
    title: "Supply orders",
    subject: "Purchase order",
    counterpart: "Buyer",
    lifecycle: "Dispatch stage",
    value: "Total",
    stages: ["Requested", "Packing", "Dispatched", "Delivered"],
    stageTones: ["neutral", "orange", "blue", "green"],
    notice: "One kitchen is waiting for confirmation.",
    attention: "Unconfirmed",
    records: [
      {
        id: "PO-0371",
        name: "Long-grain rice",
        counterpart: "Mama T’s Kitchen",
        step: 0,
        status: "Unconfirmed",
        tone: "attention",
        value: 78000,
        note: "Two 25 kg bags requested for the next kitchen restock. Confirm availability before packing.",
      },
      {
        id: "PO-0370",
        name: "Small chops trays",
        counterpart: "Gather by Funmi",
        step: 1,
        status: "Confirmed",
        tone: "purple",
        value: 32000,
        note: "Four trays of fifty pieces. The buyer requested separate packaging for vegetarian items.",
      },
      {
        id: "PO-0369",
        name: "Takeaway cartons",
        counterpart: "The Suya Yard",
        step: 2,
        status: "In transit",
        tone: "info",
        value: 18500,
        note: "One carton of 250 food boxes. Deliver to the kitchen receiving counter in Garki.",
      },
    ],
  },
};

export function WorkspaceRecordsExample({ role }: { role: WorkspaceRole }) {
  const queue = queues[role];
  const total = queue.records.reduce(
    (sum, item) => (typeof item.value === "number" ? sum + item.value : sum),
    0,
  );
  const labels = {
    vendor: ["Orders received", "Awaiting pickup", "Order value"],
    admin: ["Applications received", "Need review", "Approved"],
    foodie: ["Orders placed", "Ready for pickup", "Total ordered"],
    supplier: ["Purchase orders", "To confirm", "Order value"],
  }[role];
  return (
    <div className="ob-records-example">
      <div className="ob-record-metrics">
        <WorkspaceMetricCard
          label={labels[0]}
          value={queue.records.length}
          icon={<ClipboardList size={18} />}
        />
        <WorkspaceMetricCard
          label={labels[1]}
          value={
            queue.records.filter((item) => item.status === queue.attention)
              .length
          }
          icon={<Clock3 size={18} />}
        />
        <WorkspaceMetricCard
          label={labels[2]}
          value={
            role === "admin"
              ? queue.records.filter((item) => item.status === "Approved")
                  .length
              : naira(total)
          }
          icon={
            role === "admin" ? <BadgeCheck size={18} /> : <Wallet size={18} />
          }
        />
      </div>
      <RecordsQueue key={role} queue={queue} />
    </div>
  );
}

function RecordsQueue({ queue }: { queue: Queue }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const prefix = useId();
  const statuses = Array.from(
    new Set(queue.records.map((item) => item.status)),
  );
  const needle = query.trim().toLocaleLowerCase();
  const rows = queue.records.filter(
    (item) =>
      (!status || item.status === status) &&
      [
        item.id,
        item.name,
        item.counterpart,
        item.status,
        queue.stages[item.step],
      ].some((part) => part.toLocaleLowerCase().includes(needle)),
  );

  function clearFilters() {
    setQuery("");
    setStatus("");
  }

  return (
    <div className="ob-records-example">
      <WorkspaceCallout
        title={queue.notice}
        tone="attention"
        action={
          <WorkspaceButton
            variant="quiet"
            onClick={() => {
              setStatus(queue.attention);
              setQuery("");
              setExpandedId(
                queue.records.find((item) => item.status === queue.attention)
                  ?.id ?? null,
              );
            }}
          >
            View record <ArrowRight size={14} aria-hidden="true" />
          </WorkspaceButton>
        }
      />
      <WorkspaceCard>
        <div className="ob-table-toolbar">
          <h2>{queue.title}</h2>
          <SearchInput
            wrapperClassName="ob-table-search"
            aria-label={`Search ${queue.title.toLowerCase()}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={query ? () => setQuery("") : undefined}
            placeholder="Search records"
          />
          <NativeSelect
            wrapperClassName="ob-table-filter"
            aria-label="Filter by status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </NativeSelect>
        </div>
        <WorkspaceTable caption={queue.title}>
          <TableHeader>
            <TableRow>
              {[
                queue.subject,
                queue.counterpart,
                queue.lifecycle,
                "Status",
                queue.value,
              ].map((column) => (
                <TableHead scope="col" key={column}>
                  {column}
                </TableHead>
              ))}
              <TableHead scope="col">
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((item) => {
              const expanded = item.id === expandedId;
              const detailId = `${prefix}-${item.id}`;
              return (
                <Fragment key={item.id}>
                  <TableRow data-open={expanded}>
                    <TableHead scope="row">
                      <strong>{item.name}</strong>
                      <small>{item.id}</small>
                    </TableHead>
                    <TableCell>{item.counterpart}</TableCell>
                    <TableCell>
                      <LifecycleCell
                        current={item.step}
                        stages={queue.stages}
                        tone={queue.stageTones[item.step]}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusPill tone={item.tone}>{item.status}</StatusPill>
                    </TableCell>
                    <TableCell className="ob-record-value">
                      {typeof item.value === "number"
                        ? naira(item.value)
                        : item.value}
                    </TableCell>
                    <TableCell>
                      <button
                        className="ob-row-toggle"
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={detailId}
                        aria-label={`${expanded ? "Hide" : "Show"} details for ${item.id}`}
                        onClick={() => setExpandedId(expanded ? null : item.id)}
                      >
                        <ChevronDown size={16} aria-hidden="true" />
                      </button>
                    </TableCell>
                  </TableRow>
                  <TableRow
                    className="ob-row-detail"
                    id={detailId}
                    hidden={!expanded}
                  >
                    <TableCell colSpan={6}>
                      <strong>{item.id}</strong>
                      <p>{item.note}</p>
                    </TableCell>
                  </TableRow>
                </Fragment>
              );
            })}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={6} className="ob-table-empty">
                  No matching records.{" "}
                  <WorkspaceButton variant="quiet" onClick={clearFilters}>
                    Clear filters
                  </WorkspaceButton>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </WorkspaceTable>
        <div className="ob-table-footer">
          <span role="status">
            {rows.length} of {queue.records.length} records
          </span>
          {(query || status) && (
            <WorkspaceButton variant="quiet" onClick={clearFilters}>
              <X size={13} aria-hidden="true" />
              Clear filters
            </WorkspaceButton>
          )}
        </div>
      </WorkspaceCard>
    </div>
  );
}
