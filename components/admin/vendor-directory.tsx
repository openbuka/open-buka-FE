"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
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
  StatusPill,
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import type { AdminVendor } from "@/lib/admin-vendors";
import { VENDOR_TYPES } from "@/lib/vendor-auth-types";
import styles from "./vendor-directory.module.css";

export function VendorDirectory({ vendors }: { vendors: AdminVendor[] }) {
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("");
  const [type, setType] = useState("");
  const query = search.trim().toLowerCase();
  const rows = vendors.filter((vendor) => {
    if (visibility && vendor.published !== (visibility === "published"))
      return false;
    if (type && type !== vendor.vendorType) return false;
    return [
      vendor.businessName,
      vendor.outletName,
      vendor.neighbourhood,
      vendor.city,
      vendor.vendorType ? VENDOR_TYPES[vendor.vendorType] : "",
    ].some((value) => value.toLowerCase().includes(query));
  });
  function reset() {
    setSearch("");
    setVisibility("");
    setType("");
  }
  return (
    <WorkspaceCard className={styles.directory}>
      <div className="ob-table-toolbar">
        <h2>Registered outlets</h2>
        {vendors.length > 0 && (
          <>
            <SearchInput
              aria-label="Search vendors"
              placeholder="Search vendors"
              wrapperClassName="ob-table-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClear={search ? () => setSearch("") : undefined}
            />
            <NativeSelect
              aria-label="Vendor type"
              wrapperClassName="ob-table-filter"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              <option value="">All vendor types</option>
              {Object.entries(VENDOR_TYPES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Listing visibility"
              wrapperClassName="ob-table-filter"
              value={visibility}
              onChange={(event) => setVisibility(event.target.value)}
            >
              <option value="">All listings</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </NativeSelect>
          </>
        )}
      </div>
      {rows.length > 0 ? (
        <WorkspaceTable caption="Registered outlets">
          <TableHeader>
            <TableRow>
              {[
                "Business and outlet",
                "Vendor type",
                "Location",
                "Listing visibility",
                "Actions",
              ].map((label) => (
                <TableHead key={label} scope="col">
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((vendor) => (
              <TableRow key={vendor.slug}>
                <TableHead scope="row">
                  <strong>{vendor.businessName}</strong>
                  <small>{vendor.outletName}</small>
                </TableHead>
                <TableCell>
                  {vendor.vendorType
                    ? VENDOR_TYPES[vendor.vendorType]
                    : "Not recorded"}
                </TableCell>
                <TableCell>
                  {[vendor.neighbourhood, vendor.city]
                    .filter(Boolean)
                    .join(", ") || "Location pending"}
                </TableCell>
                <TableCell>
                  <StatusPill tone={vendor.published ? "success" : "neutral"}>
                    {vendor.published ? "Published" : "Draft"}
                  </StatusPill>
                </TableCell>
                <TableCell>
                  <div className={styles.actions}>
                    <Link
                      className={styles.link}
                      href={"/admin/vendors/" + encodeURIComponent(vendor.slug)}
                      aria-label={"View details for " + vendor.businessName}
                    >
                      View details
                    </Link>
                    {vendor.published && (
                      <Link
                        className={styles.link}
                        href={"/business/" + encodeURIComponent(vendor.slug)}
                        aria-label={
                          "View storefront for " + vendor.businessName
                        }
                      >
                        View storefront{" "}
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </WorkspaceTable>
      ) : (
        <div className={styles.empty}>
          <p>
            {vendors.length
              ? "No outlets match these filters."
              : "Vendor outlets appear here when a business completes registration."}
          </p>
          {vendors.length > 0 && (
            <WorkspaceButton onClick={reset}>Clear filters</WorkspaceButton>
          )}
        </div>
      )}
    </WorkspaceCard>
  );
}
