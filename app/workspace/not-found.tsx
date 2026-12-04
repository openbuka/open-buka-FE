import { StatusPage } from "@/components/layout/status-page";
import { WorkspaceNavigation } from "@/components/workspace/shell";

export default function WorkspaceNotFound() {
  return (
    <div className="ob-shell">
      <WorkspaceNavigation />
      <main className="ob-surface" id="main-content">
        <StatusPage status={404} workspace />
      </main>
    </div>
  );
}
