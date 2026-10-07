export function DiscoveryLoading() {
  return (
    <div
      role="status"
      aria-label="Loading places"
      className="discovery-loading"
    >
      <span className="sr-only">Finding places in your city…</span>
      <div aria-hidden="true">
        <div className="skeleton" style={{ height: 52, marginBottom: 23 }} />
        <div className="skeleton" style={{ height: 44, marginBottom: 24 }} />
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
