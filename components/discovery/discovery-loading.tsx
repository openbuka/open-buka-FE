import { PageLoader } from "@/components/layout/page-loader";

export function DiscoveryLoading() {
  return (
    <div className="discovery-loading">
      <PageLoader compact label="Finding places near you…" />
      <div aria-hidden="true">
        <div
          className="skeleton"
          style={{ height: 44, marginBlock: "23px 24px" }}
        />
        <div
          className="skeleton"
          style={{ height: 40, width: "45%", marginBottom: 25 }}
        />
        <div className="business-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <div className="skeleton business-image-wrap" />
              <div className="skeleton skeleton-title" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
