"use client";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import {
  LifecycleCell,
  StatusPill,
  WorkspaceButton,
  WorkspaceCallout,
  WorkspaceCard,
  type StatusTone,
} from "./records";

const stages = ["Requested", "Confirmed", "Dispatched", "Received"];
const steps = [
  {
    status: "Needs confirmation",
    tone: "attention",
    message: "The kitchen is waiting for stock confirmation.",
    action: "Confirm stock",
  },
  {
    status: "Confirmed",
    tone: "info",
    message: "The order is ready to pack for dispatch.",
    action: "Mark dispatched",
  },
  {
    status: "In transit",
    tone: "info",
    message: "The supplier has dispatched the order.",
    action: "Confirm receipt",
  },
  {
    status: "Delivered",
    tone: "success",
    message: "The kitchen has confirmed receipt of all four trays.",
    action: "Received",
  },
] satisfies {
  status: string;
  tone: StatusTone;
  message: string;
  action: string;
}[];

export function WorkspaceFeedbackExample() {
  const [stage, setStage] = useState(0);
  const [cancelled, setCancelled] = useState(false);
  const step = steps[stage];
  const reset = () => {
    setStage(0);
    setCancelled(false);
  };
  return (
    <div className="ob-specimens">
      <WorkspaceCard className="ob-specimen">
        <div className="ob-specimen-heading">
          <h2>Supply order</h2>
          <span>PO-0370</span>
        </div>
        <h3>Small chops trays</h3>
        <p>4 trays · 50 pieces per tray</p>
        <div className="ob-order-info">
          <div>
            <span className="ob-field-caption">Fulfilment</span>
            {cancelled ? (
              <span>Closed</span>
            ) : (
              <LifecycleCell stages={stages} current={stage} />
            )}
          </div>
          <div>
            <span className="ob-field-caption">Status</span>
            <StatusPill tone={cancelled ? "critical" : step.tone}>
              {cancelled ? "Cancelled" : step.status}
            </StatusPill>
          </div>
        </div>
        <div role="status">
          <WorkspaceCallout
            title={
              cancelled ? "The sample order has been cancelled." : step.message
            }
            tone={cancelled ? "critical" : step.tone}
          />
        </div>
        <div className="ob-specimen-actions">
          <WorkspaceButton
            variant="primary"
            disabled={cancelled || stage === steps.length - 1}
            onClick={() => setStage(stage + 1)}
          >
            {step.action}
            {stage < steps.length - 1 && (
              <ArrowRight size={15} aria-hidden="true" />
            )}
          </WorkspaceButton>
          <WorkspaceButton
            variant="danger"
            disabled={cancelled || stage >= 2}
            onClick={() => setCancelled(true)}
          >
            Cancel order
          </WorkspaceButton>
          <WorkspaceButton
            variant="quiet"
            disabled={!cancelled && stage === 0}
            onClick={reset}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset example
          </WorkspaceButton>
        </div>
      </WorkspaceCard>
      <WorkspaceCard className="ob-specimen">
        <div className="ob-specimen-heading">
          <h2>Status pills</h2>
        </div>
        <div className="ob-status-examples">
          <StatusPill>Draft</StatusPill>
          <StatusPill tone="info">In transit</StatusPill>
          <StatusPill tone="attention">Needs review</StatusPill>
          <StatusPill tone="purple">Reserved</StatusPill>
          <StatusPill tone="success">Delivered</StatusPill>
          <StatusPill tone="critical">Cancelled</StatusPill>
        </div>
      </WorkspaceCard>
    </div>
  );
}
