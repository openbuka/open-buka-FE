import Link from "next/link";
import { EmptyState } from "@/components/ui/common";
export default function NotFound() {
  return (
    <div className="container section">
      <EmptyState
        headingLevel={1}
        title="This one’s off the menu."
        description="We couldn’t find that page. Let’s get you back to something good."
      >
        <Link className="button" href="/discover">
          Explore food
        </Link>
      </EmptyState>
    </div>
  );
}
