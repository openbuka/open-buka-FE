import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/shell";
import { WorkspaceFieldsExample } from "@/components/workspace/fields";
import { WorkspaceRecordsExample } from "@/components/workspace/records-example";
import { WorkspaceSalesExample } from "@/components/workspace/sales";
import { WorkspaceFeedbackExample } from "@/components/workspace/feedback-example";
import { isWorkspaceView, views } from "@/components/workspace/views";

export function generateStaticParams() {
  return Object.keys(views).map((view) => ({ view }));
}

type PageProps = { params: Promise<{ view: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { view } = await params;
  return { title: isWorkspaceView(view) ? views[view].title : "Workspace" };
}

export default async function WorkspacePage({ params }: PageProps) {
  const { view } = await params;
  if (!isWorkspaceView(view)) notFound();
  return (
    <WorkspaceShell view={view}>
      {view === "fields" ? (
        <WorkspaceFieldsExample />
      ) : view === "components" ? (
        <WorkspaceFeedbackExample />
      ) : view === "tables" ? (
        <WorkspaceSalesExample />
      ) : (
        <WorkspaceRecordsExample role={view} />
      )}
    </WorkspaceShell>
  );
}
