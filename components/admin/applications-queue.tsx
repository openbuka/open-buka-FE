"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { reviewApplicationAction } from "@/app/admin/application-actions";
import { NativeSelect } from "@/components/ui/native-select";
import { SearchInput } from "@/components/ui/search-input";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WorkspaceTextarea } from "@/components/workspace/fields";
import {
  StatusPill,
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import {
  applicationStatusLabels,
  type AdminApplication,
} from "@/lib/admin-application-types";
import { VENDOR_TYPES } from "@/lib/vendor-auth-types";
import dialogStyles from "@/components/vendor/vendor-dialog.module.css";
import styles from "./applications.module.css";

const tones = {
  submitted: "info",
  in_review: "attention",
  approved: "success",
  declined: "critical",
} as const;
const date = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Africa/Lagos",
});

function ReviewDialog({
  application,
  close,
}: {
  application: AdminApplication;
  close: (message?: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const locked = useRef(false);
  const { businessName, status } = application;
  const active = status === "submitted" || status === "in_review";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const form = new FormData(
      event.currentTarget,
      (event.nativeEvent as SubmitEvent).submitter,
    );
    form.set("id", application.id);
    form.set("expected", status);
    locked.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = await reviewApplicationAction(form);
        if (result.ok)
          close(`${businessName} · ${applicationStatusLabels[result.status]}`);
        else setError(result.error);
      } catch {
        setError(
          "Couldn’t confirm the update. Reopen the application to check its status.",
        );
      } finally {
        locked.current = false;
      }
    });
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !locked.current) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={dialogStyles.overlay} />
        <Dialog.Content
          className={`ob-workspace ${dialogStyles.dialog}`}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <Dialog.Title className={dialogStyles.title}>
            {businessName}
          </Dialog.Title>
          <Dialog.Description className={dialogStyles.description}>
            {VENDOR_TYPES[application.vendorType]} · {application.outletName}
          </Dialog.Description>
          <dl className={styles.details}>
            <div>
              <dt>Application status</dt>
              <dd>
                <StatusPill tone={tones[status]}>
                  {applicationStatusLabels[status]}
                </StatusPill>
              </dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>
                {application.submittedAt
                  ? date.format(new Date(application.submittedAt))
                  : "Date unavailable"}
              </dd>
            </div>
            {application.reviewedBy && (
              <div>
                <dt>Last reviewed by</dt>
                <dd>{application.reviewedBy}</dd>
              </div>
            )}
            {application.reviewedAt && (
              <div>
                <dt>Last reviewed</dt>
                <dd>{date.format(new Date(application.reviewedAt))}</dd>
              </div>
            )}
          </dl>
          {application.note && (
            <p className={styles.previousNote}>{application.note}</p>
          )}
          <form onSubmit={submit} aria-busy={pending}>
            {active && (
              <WorkspaceTextarea
                label="Review note"
                name="note"
                maxLength={800}
                disabled={pending}
                hint="The vendor can read this note in Settings. Give a reason when declining."
              />
            )}
            {error && (
              <p role="alert" className={dialogStyles.error}>
                {error}
              </p>
            )}
            <div className={dialogStyles.actions}>
              <WorkspaceButton
                disabled={pending}
                variant="quiet"
                onClick={() => close()}
              >
                {active ? "Cancel" : "Close"}
              </WorkspaceButton>
              {status === "submitted" && (
                <WorkspaceButton
                  type="submit"
                  name="decision"
                  value="in_review"
                  variant="primary"
                  disabled={pending}
                >
                  Start review
                </WorkspaceButton>
              )}
              {status === "in_review" && (
                <>
                  <WorkspaceButton
                    type="submit"
                    name="decision"
                    value="declined"
                    variant="danger"
                    disabled={pending}
                  >
                    Decline application
                  </WorkspaceButton>
                  <WorkspaceButton
                    type="submit"
                    name="decision"
                    value="approved"
                    variant="primary"
                    disabled={pending}
                  >
                    Approve application
                  </WorkspaceButton>
                </>
              )}
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ApplicationsQueue({
  applications,
  applicationId,
}: {
  applications: AdminApplication[];
  applicationId?: string;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<AdminApplication | null>(
    () => applications.find((row) => row.id === applicationId) ?? null,
  );
  const [message, setMessage] = useState(
    applicationId && !selected
      ? "This application is no longer in the queue."
      : "",
  );
  const opener = useRef<HTMLButtonElement | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const term = search.trim().toLowerCase();
  const rows = applications.filter(
    (a) =>
      (!status || a.status === status) &&
      [a.businessName, a.outletName, VENDOR_TYPES[a.vendorType]].some((text) =>
        text.toLowerCase().includes(term),
      ),
  );
  return (
    <WorkspaceCard className={styles.queue}>
      <div className="ob-table-toolbar">
        <h2>Application queue</h2>
        <SearchInput
          ref={searchInput}
          wrapperClassName="ob-table-search"
          aria-label="Search applications"
          placeholder="Search businesses"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onClear={search ? () => setSearch("") : undefined}
        />
        <NativeSelect
          wrapperClassName="ob-table-filter"
          aria-label="Application status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {Object.entries(applicationStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <p role="status" className={styles.result}>
        {message}
      </p>
      {rows.length ? (
        <WorkspaceTable caption="Vendor applications">
          <TableHeader>
            <TableRow>
              {[
                "Business",
                "Business type",
                "Submitted",
                "Status",
                "Action",
              ].map((label) => (
                <TableHead scope="col" key={label}>
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id}>
                <TableHead scope="row">
                  <strong>{a.businessName}</strong>
                  <small>{a.outletName}</small>
                </TableHead>
                <TableCell>{VENDOR_TYPES[a.vendorType]}</TableCell>
                <TableCell>
                  {a.submittedAt
                    ? date.format(new Date(a.submittedAt))
                    : "Date unavailable"}
                </TableCell>
                <TableCell>
                  <StatusPill tone={tones[a.status]}>
                    {applicationStatusLabels[a.status]}
                  </StatusPill>
                </TableCell>
                <TableCell>
                  <WorkspaceButton
                    aria-label={`Review ${a.businessName}`}
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      opener.current = event.currentTarget;
                      setMessage("");
                      setSelected(a);
                    }}
                  >
                    Review
                  </WorkspaceButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </WorkspaceTable>
      ) : (
        <p className={styles.empty}>
          {applications.length
            ? "No applications match your filters."
            : "Vendor applications appear here when a business completes registration."}
        </p>
      )}
      {selected && (
        <ReviewDialog
          application={selected}
          close={(saved) => {
            setSelected(null);
            if (applicationId) {
              const url = new URL(window.location.href);
              url.searchParams.delete("application");
              window.history.replaceState(null, "", url);
            }
            if (saved) setMessage(saved);
            requestAnimationFrame(() =>
              (opener.current?.isConnected
                ? opener.current
                : searchInput.current
              )?.focus(),
            );
          }}
        />
      )}
    </WorkspaceCard>
  );
}
