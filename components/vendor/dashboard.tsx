"use client";

import { ArrowRight } from "lucide-react";
import { openVendorWorkspace } from "@/app/vendor/actions";
import { WorkspaceButton } from "@/components/workspace/records";
import { buildAnalyticsReport } from "@/lib/vendor-analytics";
import type { DashboardVendor } from "./dashboard-data";
import { VendorOrderDesk } from "./order-desk";
import { VendorOrderBanner, VendorQueue } from "./order-overview";
import { VendorMetricCards, VendorSalesChart } from "./performance";
import { useVendorWorkspaceControls } from "./workspace-shell";

export function VendorDashboard({
  vendor,
  today,
  orderRef,
}: {
  vendor: Pick<
    DashboardVendor,
    | "role"
    | "orders"
    | "menuItems"
    | "selectedWorkspaceId"
    | "outletName"
    | "outletOpen"
    | "analyticsDays"
    | "workspaces"
    | "businessName"
  >;
  today: string;
  orderRef?: string;
}) {
  const { openTicket } = useVendorWorkspaceControls();
  const management = vendor.role === "management";
  const managementOutlet =
    !management &&
    vendor.workspaces.find(
      (workspace) =>
        workspace.businessName === vendor.businessName &&
        workspace.role === "management",
    );
  return (
    <>
      {managementOutlet && (
        <form action={openVendorWorkspace} className="vd-heading-tools">
          <input type="hidden" name="workspaceId" value={managementOutlet.id} />
          <WorkspaceButton
            type="submit"
            aria-label={`Open ${managementOutlet.outletName} management overview`}
          >
            Management overview · {managementOutlet.outletName}{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </WorkspaceButton>
        </form>
      )}
      <VendorOrderBanner
        orders={vendor.orders}
        open={vendor.outletOpen}
        openTicket={openTicket}
      />
      {management ? (
        <>
          <VendorMetricCards
            report={buildAnalyticsReport(vendor.analyticsDays, {
              start: today,
              end: today,
            })}
            comparisonLabel="yesterday"
          />
          <div className="vd-overview">
            <VendorSalesChart days={vendor.analyticsDays} today={today} />
            <VendorQueue orders={vendor.orders} openTicket={openTicket} />
          </div>
        </>
      ) : (
        <VendorOrderDesk
          orders={vendor.orders}
          menuItems={vendor.menuItems}
          workspaceId={vendor.selectedWorkspaceId}
          outletName={vendor.outletName}
          today={today}
          role={vendor.role}
          variant="dashboard"
          orderRef={orderRef}
        />
      )}
    </>
  );
}
