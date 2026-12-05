import Link from "next/link";
import { ArrowRight, ArrowUpRight, ClipboardList } from "lucide-react";
import { DashboardWorklists } from "@/components/admin/dashboard-worklists";
import { MarketplaceOverview } from "@/components/admin/marketplace-overview";
import { OperationsCards } from "@/components/admin/operations-cards";
import { getAdminInsights } from "@/lib/admin-insights";
import { getAdminOverview } from "@/lib/admin-operations";
import styles from "@/components/admin/dashboard.module.css";

export const metadata = { title: "Admin dashboard" };

export default async function AdminDashboard({
  searchParams,
}: PageProps<"/admin/dashboard">) {
  const period = (await searchParams).days === "7" ? 7 : 30;
  const [overview, insights] = await Promise.all([
    getAdminOverview(),
    getAdminInsights(period),
  ]);
  const {
    submittedCount,
    inReviewCount,
    vendorCount,
    publishedCount,
    queue,
    activity,
  } = overview;
  const publishedShare = vendorCount ? (publishedCount / vendorCount) * 100 : 0;
  return (
    <div className={styles.dashboard}>
      <MarketplaceOverview insights={insights} period={period} />
      <div className={styles.operations}>
        <h2 className={styles.sectionTitle}>Current operations</h2>
        <OperationsCards insights={insights} />
        <div className={styles.summary}>
          <section className={styles.review} aria-labelledby="review-heading">
            <div className={styles.reviewContent}>
              <h2 id="review-heading">
                <ClipboardList size={18} aria-hidden="true" /> Vendor
                applications
              </h2>
              <dl className={styles.workload}>
                <div>
                  <dt>Awaiting review</dt>
                  <dd>{submittedCount.toLocaleString("en-NG")}</dd>
                </div>
                <div>
                  <dt>In review</dt>
                  <dd>{inReviewCount.toLocaleString("en-NG")}</dd>
                </div>
              </dl>
              <Link className={styles.action} href="/admin/applications">
                Open review queue <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>
          <section
            className={styles.storefronts}
            aria-labelledby="storefront-heading"
          >
            <h2 id="storefront-heading">Storefront visibility</h2>
            <div className={styles.breakdown}>
              <div
                className={styles.ring}
                style={{
                  background: `conic-gradient(var(--published) ${publishedShare}%, var(--draft) 0)`,
                }}
              >
                <div>
                  <strong>{vendorCount.toLocaleString("en-NG")}</strong>
                  <span>Registered outlets</span>
                </div>
              </div>
              <dl className={styles.legend}>
                <div>
                  <dt>Published</dt>
                  <dd>{publishedCount.toLocaleString("en-NG")}</dd>
                </div>
                <div>
                  <dt>Draft</dt>
                  <dd>
                    {(vendorCount - publishedCount).toLocaleString("en-NG")}
                  </dd>
                </div>
              </dl>
            </div>
            <Link className={styles.directory} href="/admin/vendors">
              Vendor directory <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </section>
        </div>
      </div>
      <DashboardWorklists queue={queue} activity={activity} />
    </div>
  );
}
