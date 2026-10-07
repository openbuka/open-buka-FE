"use client";
import { EmptyState } from "@/components/ui/common";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container section">
      <EmptyState
        headingLevel={1}
        title="Something went wrong. Let’s try that again."
        description="Your next good discovery is still out there."
      >
        <button className="button" onClick={reset}>
          Try again
        </button>
      </EmptyState>
    </div>
  );
}
