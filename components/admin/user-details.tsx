import Link from "next/link";
import { ArrowRight, Settings } from "lucide-react";
import { StatusPill, WorkspaceCard } from "@/components/workspace/records";
import type { AdminUserDetails } from "@/lib/admin-users";
import { UserAccessControl } from "./user-access-control";
import { DeleteUserButton } from "./user-delete-button";
import { UserEditor } from "./user-editor";
import { userDisplayName, userKindLabel, userKindIcon } from "./user-labels";
import styles from "./user-details.module.css";

export function AdminUserDetailsView({ user }: { user: AdminUserDetails }) {
  const Icon = userKindIcon[user.kind];
  const active = user.status === "active";
  return (
    <div className={styles.details}>
      <WorkspaceCard className={styles.profile}>
        <header className={styles.header}>
          <span className={styles.avatar}>
            <Icon size={28} aria-hidden="true" />
          </span>
          <div className={styles.identity}>
            <p>{userKindLabel[user.kind]}</p>
            <h2>{userDisplayName(user)}</h2>
          </div>
          <StatusPill tone={active ? "success" : "critical"}>
            {active ? "Active" : "Suspended"}
          </StatusPill>
        </header>
        <dl className={styles.facts}>
          <div>
            <dt>Display name</dt>
            <dd>{user.name || "Not recorded"}</dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>{user.email || "Not recorded"}</dd>
          </div>
        </dl>
        <div className={styles.profileAction}>
          {user.isSelf ? (
            <Link
              href="/admin/settings"
              className="ob-action ob-action--secondary"
            >
              <Settings aria-hidden="true" size={16} /> Account settings
            </Link>
          ) : (
            <UserEditor
              user={{
                id: user.id,
                kind: user.kind,
                name: user.name,
                email: user.email,
                version: user.version,
              }}
            />
          )}
        </div>
      </WorkspaceCard>
      {user.kind === "vendor" && (
        <WorkspaceCard className={styles.panel}>
          <h3>Registered stores</h3>
          {user.stores.length ? (
            <ul className={styles.stores}>
              {user.stores.map((store) => (
                <li key={store.slug}>
                  <Link
                    href={"/admin/vendors/" + encodeURIComponent(store.slug)}
                  >
                    <span>
                      <strong>{store.business}</strong>
                      <small>{store.outlet}</small>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>This vendor has no registered stores.</p>
          )}
        </WorkspaceCard>
      )}
      {!user.isSelf && (
        <WorkspaceCard className={styles.panel}>
          <h3>Account access</h3>
          <p>
            {active
              ? "This user can sign in to OpenBuka."
              : "Sign-in is suspended for this account."}
          </p>
          <UserAccessControl
            id={user.id}
            kind={user.kind}
            status={user.status}
            version={user.version}
            label={userDisplayName(user)}
          />
          <div className={styles.deleteRow}>
            <DeleteUserButton
              id={user.id}
              kind={user.kind}
              version={user.version}
              label={userDisplayName(user)}
            />
          </div>
        </WorkspaceCard>
      )}
    </div>
  );
}
