"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ListFilter,
  Pencil,
  Settings2,
  Trash2,
  UserRoundPlus,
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
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import { VENDOR_ROLES, type VendorTeamMember } from "@/lib/vendor-auth-types";
import { TeamMemberDialog } from "./team-member-dialogs";
import { useVendorWorkspaceControls } from "./workspace-shell";
import styles from "./team.module.css";

type MemberDialog =
  { mode: "add" } | { mode: "edit" | "remove"; member: VendorTeamMember };

export function VendorTeam({
  members,
  workspaceId,
  businessName,
  outletName,
}: {
  members: VendorTeamMember[];
  workspaceId: string;
  businessName: string;
  outletName: string;
}) {
  const { openSwitcher } = useVendorWorkspaceControls();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [dialog, setDialog] = useState<MemberDialog | null>(null);
  const [message, setMessage] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = query.trim().toLowerCase();
  const visible = members.filter(
    (member) =>
      (!role || member.role === role) &&
      (member.name.toLowerCase().includes(search) ||
        member.email.toLowerCase().includes(search)),
  );

  function openDialog(selection: MemberDialog, button: HTMLButtonElement) {
    opener.current = button;
    setMessage("");
    setDialog(selection);
  }

  function closeDialog(confirmation?: string) {
    if (confirmation) {
      setMessage(confirmation);
      if (dialog?.mode === "add") {
        setQuery("");
        setRole("");
      }
    }
    setDialog(null);
    requestAnimationFrame(() => {
      const target =
        !confirmation && opener.current?.isConnected
          ? opener.current
          : heading.current;
      target?.focus({ preventScroll: true });
    });
  }

  return (
    <section className={styles.team} aria-labelledby="vendor-team-heading">
      <WorkspaceCard className={styles.directory}>
        <div className={styles.header}>
          <div>
            <h2 id="vendor-team-heading" ref={heading} tabIndex={-1}>
              Team members
            </h2>
            <button
              type="button"
              className={styles.outlet}
              onClick={openSwitcher}
              aria-haspopup="dialog"
              aria-label="Switch workspace"
              title="Switch workspace"
            >
              {businessName} · {outletName}
              <ArrowLeftRight size={14} aria-hidden="true" />
            </button>
          </div>
          <WorkspaceButton
            className={styles.add}
            variant="primary"
            onClick={(event) =>
              openDialog({ mode: "add" }, event.currentTarget)
            }
          >
            <UserRoundPlus size={17} aria-hidden="true" /> Add team member
          </WorkspaceButton>
        </div>
        <div className={styles.toolbar}>
          <SearchInput
            wrapperClassName={styles.search}
            aria-label="Search team members"
            placeholder="Search by name or email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={query ? () => setQuery("") : undefined}
          />
          <NativeSelect
            wrapperClassName={styles.filter}
            aria-label="Filter by workspace role"
            value={role}
            leadingIcon={<ListFilter size={16} />}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="">All roles</option>
            {Object.entries(VENDOR_ROLES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
          <span className={styles.count} role="status">
            {role || search
              ? `${visible.length} of ${members.length}`
              : members.length}{" "}
            {members.length === 1 ? "member" : "members"}
          </span>
        </div>
        {visible.length ? (
          <WorkspaceTable caption={`Team members at ${outletName}`}>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Member</TableHead>
                <TableHead scope="col" className={styles.roleColumn}>
                  Workspace role
                </TableHead>
                <TableHead scope="col" className={styles.actionsColumn}>
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((member) => {
                const nameParts = member.name.trim().split(/\s+/);
                const initials =
                  nameParts.length > 1
                    ? nameParts[0].charAt(0) +
                      nameParts[nameParts.length - 1].charAt(0)
                    : nameParts[0].charAt(0);
                return (
                  <TableRow key={member.id}>
                    <TableHead scope="row">
                      <div className={styles.identity}>
                        <span aria-hidden="true" className={styles.avatar}>
                          {initials.toUpperCase()}
                        </span>
                        <div className={styles.details}>
                          <div className={styles.name}>
                            <strong>{member.name}</strong>
                            {member.isCurrentUser && (
                              <span className={styles.you}>You</span>
                            )}
                          </div>
                          <span className={styles.email}>{member.email}</span>
                          <span className={styles.mobileRole}>
                            {VENDOR_ROLES[member.role]}
                          </span>
                        </div>
                      </div>
                    </TableHead>
                    <TableCell className={styles.roleColumn}>
                      {VENDOR_ROLES[member.role]}
                    </TableCell>
                    <TableCell className={styles.actionsColumn}>
                      <div className={styles.actions}>
                        {member.isCurrentUser ? (
                          <Link
                            className={styles.account}
                            href="/vendor/settings"
                            aria-label="Account settings"
                            title="Account settings"
                          >
                            <Settings2 size={16} aria-hidden="true" />
                            <span>Account settings</span>
                          </Link>
                        ) : (
                          <>
                            <WorkspaceButton
                              variant="quiet"
                              aria-label={`Edit ${member.name}`}
                              title={`Edit ${member.name}`}
                              onClick={(event) =>
                                openDialog(
                                  { mode: "edit", member },
                                  event.currentTarget,
                                )
                              }
                            >
                              <Pencil size={15} aria-hidden="true" />
                              <span>Edit</span>
                            </WorkspaceButton>
                            <WorkspaceButton
                              variant="quiet"
                              className={styles.remove}
                              aria-label={`Remove ${member.name}`}
                              title={`Remove ${member.name}`}
                              onClick={(event) =>
                                openDialog(
                                  { mode: "remove", member },
                                  event.currentTarget,
                                )
                              }
                            >
                              <Trash2 size={15} aria-hidden="true" />
                              <span>Remove</span>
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
            <p>
              {members.length
                ? "No members match these filters."
                : "No team members yet."}
            </p>
            {(role || search) && (
              <WorkspaceButton
                onClick={() => {
                  setQuery("");
                  setRole("");
                }}
              >
                Clear filters
              </WorkspaceButton>
            )}
          </div>
        )}
      </WorkspaceCard>
      <p role="status" className={styles.feedback}>
        {message}
      </p>
      {dialog && (
        <TeamMemberDialog
          {...dialog}
          workspaceId={workspaceId}
          outletName={outletName}
          onClose={() => closeDialog()}
          onSaved={closeDialog}
        />
      )}
    </section>
  );
}
