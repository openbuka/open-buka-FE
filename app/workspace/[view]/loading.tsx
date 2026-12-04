import { PageLoader } from "@/components/layout/page-loader";
import { WorkspaceNavigation } from "@/components/workspace/shell";

export default function Loading() {
  return (
    <div className="ob-shell">
      <WorkspaceNavigation />
      <div className="ob-surface">
        <header className="ob-topbar">Workspace</header>
        <main className="ob-canvas" id="main-content">
          <PageLoader label="Loading workspace…" />
        </main>
      </div>
    </div>
  );
}
