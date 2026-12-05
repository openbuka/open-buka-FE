import { Check, Clock3, X } from "lucide-react";

export const reviewEvents = {
  in_review: { label: "Review started", icon: Clock3, tone: "attention" },
  approved: { label: "Application approved", icon: Check, tone: "success" },
  declined: { label: "Application declined", icon: X, tone: "critical" },
} as const;
