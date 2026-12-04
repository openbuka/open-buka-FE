"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { availableVendorPages } from "@/lib/vendor-navigation";
import {
  VendorRail,
  VendorTopbar,
  type VendorChromeData,
} from "./workspace-chrome";

type WorkspaceControls = {
  openSwitcher: () => void;
  openTicket: (ref: string) => void;
  ticketRequest: number;
};
const Controls = createContext<WorkspaceControls | null>(null);

export function useVendorWorkspaceControls() {
  const controls = useContext(Controls);
  if (!controls)
    throw new Error("Vendor workspace controls require a workspace layout.");
  return controls;
}

export function VendorWorkspaceShell({
  vendor,
  children,
  today,
  greeting,
}: {
  vendor: VendorChromeData;
  children: ReactNode;
  today: string;
  greeting: string;
}) {
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const available = availableVendorPages(vendor.role);
  const section = available.find(({ key }) => key === segment) ?? available[0];
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [ticketRequest, setTicketRequest] = useState(0);

  function openTicket(ref: string) {
    const path =
      segment === "dashboard" && vendor.role === "order-desk"
        ? "/vendor/dashboard"
        : "/vendor/orders";
    const href = path + "?" + new URLSearchParams({ order: ref });
    if (href === window.location.pathname + window.location.search) {
      setTicketRequest((request) => request + 1);
    } else {
      router.push(href, { scroll: false });
    }
  }

  return (
    <Controls.Provider
      value={{
        openSwitcher: () => setSwitcherOpen(true),
        openTicket,
        ticketRequest,
      }}
    >
      <div className="ob-workspace ob-shell vd-shell">
        <VendorRail view={section.key} available={available} />
        <div className="ob-surface" data-view={section.key}>
          <VendorTopbar
            vendor={vendor}
            today={today}
            greeting={greeting}
            openTicket={openTicket}
            section={section}
            hasDashboard={available.some(({ key }) => key === "dashboard")}
            switcherOpen={switcherOpen}
            onSwitcherOpenChange={setSwitcherOpen}
          />
          <main
            id="main-content"
            aria-labelledby="vendor-page-title"
            tabIndex={-1}
            className="ob-canvas vd-canvas"
          >
            {children}
          </main>
        </div>
      </div>
    </Controls.Provider>
  );
}
