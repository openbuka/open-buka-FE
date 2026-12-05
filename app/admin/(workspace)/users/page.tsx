import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { UserEditor } from "@/components/admin/user-editor";
import {
  userDisplayName,
  userKindLabel,
  userKindIcon,
} from "@/components/admin/user-labels";
import { NativeSelect } from "@/components/ui/native-select";
import { SearchInput } from "@/components/ui/search-input";
import {
  StatusPill,
  WorkspaceCard,
  WorkspaceButton,
} from "@/components/workspace/records";
import { getAdminUsers } from "@/lib/admin-users";
import styles from "@/components/admin/user-directory.module.css";

export const metadata = { title: "User management" };

const statuses = {
  all: "All users",
  active: "Active",
  suspended: "Suspended",
} as const;

function usersHref(query: string, kind: string, status: string, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (kind !== "all") params.set("kind", kind);
  if (status !== "all") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  return "/admin/users" + (params.size ? "?" + params : "");
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 160) : "";
  const kind =
    typeof params.kind === "string" && Object.hasOwn(userKindLabel, params.kind)
      ? params.kind
      : "all";
  const status =
    params.status === "active" || params.status === "suspended"
      ? params.status
      : "all";
  const requestedPage =
    typeof params.page === "string" ? Number(params.page) : 1;
  const { users, total, page, pages, counts } = await getAdminUsers({
    query,
    kind,
    status,
    page: requestedPage,
  });
  const filtered = Boolean(query) || kind !== "all" || status !== "all";

  return (
    <WorkspaceCard className={styles.directory}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2>Account directory</h2>
          <UserEditor />
        </div>
        <nav className={styles.tabs} aria-label="Filter by account status">
          {(Object.keys(statuses) as Array<keyof typeof statuses>).map(
            (value) => (
              <Link
                key={value}
                href={usersHref(query, kind, value)}
                scroll={false}
                aria-current={value === status ? "true" : undefined}
              >
                {statuses[value]}{" "}
                <span>{counts[value].toLocaleString("en-NG")}</span>
              </Link>
            ),
          )}
        </nav>
      </header>
      <Form
        key={usersHref(query, kind, status)}
        action="/admin/users"
        role="search"
        aria-label="Find users"
        className={styles.filters}
        scroll={false}
      >
        {status !== "all" && (
          <input type="hidden" name="status" value={status} />
        )}
        <SearchInput
          name="q"
          aria-label="Search users"
          placeholder="Search name, email or business"
          maxLength={160}
          defaultValue={query}
        />
        <NativeSelect name="kind" aria-label="Account type" defaultValue={kind}>
          <option value="all">All account types</option>
          {Object.entries(userKindLabel).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <WorkspaceButton type="submit">Apply filters</WorkspaceButton>
        {filtered && (
          <Link href="/admin/users" className={styles.reset} scroll={false}>
            Clear filters
          </Link>
        )}
      </Form>
      {users.length > 0 ? (
        <>
          <div className={styles.legend} aria-hidden="true">
            <span>User</span>
            <span>Account type</span>
            <span>Access</span>
          </div>
          <ul className={styles.rows} aria-label="User accounts">
            {users.map((user) => {
              const Icon = userKindIcon[user.kind];
              const name = userDisplayName(user);
              return (
                <li key={user.kind + user.id}>
                  <Link
                    href={
                      "/admin/users/" +
                      user.kind +
                      "/" +
                      encodeURIComponent(user.id)
                    }
                    className={styles.row}
                    aria-label={"Manage " + name}
                    aria-describedby={user.id + "-kind " + user.id + "-status"}
                  >
                    <span className={styles.identity}>
                      <span className={styles.avatar} data-kind={user.kind}>
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <span className={styles.copy}>
                        <strong>
                          {name}
                          {user.isSelf && <small> (you)</small>}
                        </strong>
                        {user.email && user.email !== name && (
                          <span>{user.email}</span>
                        )}
                        {user.scope && user.scope !== name && (
                          <span>{user.scope}</span>
                        )}
                      </span>
                    </span>
                    <span className={styles.kind} id={user.id + "-kind"}>
                      {userKindLabel[user.kind]}
                    </span>
                    <span className={styles.status} id={user.id + "-status"}>
                      <StatusPill
                        tone={
                          user.status === "active" ? "success" : "attention"
                        }
                      >
                        {statuses[user.status]}
                      </StatusPill>
                    </span>
                    <ChevronRight
                      className={styles.chevron}
                      size={17}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className={styles.empty}>
          <SearchX size={26} aria-hidden="true" />
          <h3>No users found</h3>
          <p>Try a different name, email or account filter.</p>
        </div>
      )}
      <footer className={styles.footer}>
        <span aria-live="polite">
          {total.toLocaleString("en-NG")} {total === 1 ? "account" : "accounts"}
          {filtered && " matching your filters"}
        </span>
        {pages > 1 && (
          <nav aria-label="User directory pages">
            {page > 1 && (
              <Link
                className="ob-action ob-action--secondary"
                href={usersHref(query, kind, status, page - 1)}
              >
                <ChevronLeft size={14} /> Previous
              </Link>
            )}
            <span>
              Page {page} of {pages}
            </span>
            {page < pages && (
              <Link
                className="ob-action ob-action--secondary"
                href={usersHref(query, kind, status, page + 1)}
              >
                Next <ChevronRight size={14} />
              </Link>
            )}
          </nav>
        )}
      </footer>
    </WorkspaceCard>
  );
}
