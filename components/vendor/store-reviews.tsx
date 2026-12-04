import { useId } from "react";
import { MessageSquareText, Star } from "lucide-react";
import { WorkspaceCard } from "@/components/workspace/records";
import type { VendorStoreReview } from "@/lib/vendor-reviews";
import styles from "./store-reviews.module.css";

const levels = [5, 4, 3, 2, 1] as const;
const reviewDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

function ReviewStars({ rating }: { rating: VendorStoreReview["rating"] }) {
  return (
    <span
      className={styles.stars}
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {levels.map((level, index) => (
        <Star
          key={level}
          size={14}
          aria-hidden="true"
          fill={index < rating ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

export function VendorStoreReviews({
  businessName,
  outletName,
  reviews,
}: {
  businessName: string;
  outletName: string;
  reviews: readonly VendorStoreReview[];
}) {
  const heading = useId();
  const counts = [0, 0, 0, 0, 0, 0];
  let total = 0;
  let commentCount = 0;
  for (const review of reviews) {
    counts[review.rating]++;
    total += review.rating;
    if (review.comment?.trim()) commentCount++;
  }
  return (
    <WorkspaceCard asChild>
      <section aria-labelledby={heading} className={styles.panel}>
        <header className={styles.header}>
          <span className={styles.icon}>
            <MessageSquareText size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 id={heading}>Customer reviews</h2>
            <p>
              {businessName} · {outletName}
            </p>
          </div>
        </header>
        {reviews.length === 0 ? (
          <div className={styles.empty}>
            <h3>No ratings yet</h3>
            <p>
              Customer ratings and comments for this outlet will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className={styles.summary}>
              <div>
                <p className={styles.caption}>Average rating</p>
                <p className={styles.average}>
                  <strong>{(total / reviews.length).toFixed(1)}</strong>
                  <span>out of 5</span>
                </p>
                <p className={styles.counts}>
                  {reviews.length} {reviews.length === 1 ? "rating" : "ratings"}
                  {" · "}
                  {commentCount} {commentCount === 1 ? "comment" : "comments"}
                </p>
              </div>
              <dl className={styles.distribution} aria-label="Rating breakdown">
                {levels.map((level) => (
                  <div key={level}>
                    <dt>
                      {level}
                      <Star aria-hidden="true" size={11} />
                      <span className="sr-only">
                        {level === 1 ? " star" : " stars"}
                      </span>
                    </dt>
                    <dd>
                      <span className={styles.track} aria-hidden="true">
                        <span
                          style={{
                            width: `${(100 * counts[level]) / reviews.length}%`,
                          }}
                        />
                      </span>
                      <span>{counts[level]}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <ol
              className={styles.reviews}
              aria-label="Customer ratings and comments"
            >
              {reviews.map((review) => (
                <li key={review.id}>
                  <div className={styles.byline}>
                    <strong>{review.author}</strong>
                    <time dateTime={review.createdAt}>
                      {reviewDate.format(new Date(review.createdAt))}
                    </time>
                  </div>
                  <ReviewStars rating={review.rating} />
                  {review.comment?.trim() && (
                    <p className={styles.comment}>{review.comment}</p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </WorkspaceCard>
  );
}
