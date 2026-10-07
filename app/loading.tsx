export default function Loading() {
  return (
    <div
      className="container section"
      role="status"
      aria-label="Finding something good"
    >
      <div
        className="skeleton"
        style={{ height: 50, width: "60%", marginBottom: 35 }}
      />
      <div className="business-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="skeleton skeleton-image" />
            <div className="skeleton skeleton-title" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <span className="sr-only">Finding something good…</span>
    </div>
  );
}
