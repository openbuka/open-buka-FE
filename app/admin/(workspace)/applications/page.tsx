import { ApplicationsQueue } from "@/components/admin/applications-queue";
import { getAdminApplications } from "@/lib/admin-operations";

export const metadata = { title: "Vendor applications" };

export default async function ApplicationsPage({
  searchParams,
}: PageProps<"/admin/applications">) {
  const [applications, query] = await Promise.all([
    getAdminApplications(),
    searchParams,
  ]);
  const applicationId =
    typeof query.application === "string" ? query.application : undefined;
  return (
    <ApplicationsQueue
      key={applicationId}
      applications={applications}
      applicationId={applicationId}
    />
  );
}
