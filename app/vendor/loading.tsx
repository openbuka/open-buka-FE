import { PageLoader } from "@/components/layout/page-loader";

export default function Loading() {
  return (
    <main id="main-content">
      <PageLoader label="Loading vendor workspace…" />
    </main>
  );
}
