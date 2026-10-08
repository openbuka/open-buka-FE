"use client";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/common";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container section">
      <EmptyState
        headingLevel={1}
        title="Something went wrong. Let’s try that again."
        description="Your next good discovery is still out there."
      >
        <Button variant="plain" className="button" onClick={reset}>
          Try again
        </Button>
      </EmptyState>
    </div>
  );
}
