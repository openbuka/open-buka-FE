import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { libraryViews, roleViews, views, type WorkspaceView } from "./views";
import { MobileWorkspaceNavigation } from "./mobile-navigation";

function WorkspaceNavGroup({
  label,
  entries,
  active,
}: {
  label: string;
  entries: readonly WorkspaceView[];
  active?: WorkspaceView;
}) {
  return (
    <nav aria-label={label} className="ob-nav-group">
      <p>{label}</p>
      <ul>
        {entries.map((key) => {
          const { icon: Icon, label: itemLabel } = views[key];
          return (
            <li key={key}>
              <Link
                href={`/workspace/${key}`}
                aria-current={active === key ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={1.65} aria-hidden="true" />
                {itemLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function WorkspaceNavigation({ view }: { view?: WorkspaceView }) {
  return (
    <aside className="ob-rail" aria-label="Workspace navigation">
      <Link className="ob-wordmark" href="/" aria-label="OpenBuka homepage">
        <Image src="/logo-inverse.svg" alt="" width={127} height={33} />
      </Link>
      <MobileWorkspaceNavigation view={view} />
      <div className="ob-rail-groups">
        <WorkspaceNavGroup
          label="Role previews"
          entries={roleViews}
          active={view}
        />
        <WorkspaceNavGroup
          label="Component library"
          entries={libraryViews}
          active={view}
        />
      </div>
      <Link className="ob-website-link" href="/">
        OpenBuka website <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </aside>
  );
}

export function WorkspaceShell({
  view,
  children,
}: {
  view: WorkspaceView;
  children: ReactNode;
}) {
  const { title, label, context, icon: Icon } = views[view];
  return (
    <div className="ob-shell">
      <WorkspaceNavigation view={view} />
      <div className="ob-surface">
        <header className="ob-topbar">
          <div className="ob-location">
            <span>Workspace</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{label}</strong>
          </div>
          <span className="ob-context">
            <Icon size={16} aria-hidden="true" />
            {context}
          </span>
        </header>
        <main className="ob-canvas" id="main-content">
          <h1>{title}</h1>
          <p className="ob-intro">
            {view === "fields"
              ? "Try the input states and validation used across the workspaces."
              : view === "components"
                ? "Primary actions, status and progress in a supply order."
                : view === "tables"
                  ? "Explore sample sales by reporting period."
                  : "Workspace preview with sample records."}
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
