"use client";

import Link from "next/link";
import { useId, useState, useTransition, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, Clock3, Copy, Store } from "lucide-react";
import { saveStorefrontAction } from "@/app/vendor/storefront-actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  WorkspaceInput,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/workspace/fields";
import {
  StatusPill,
  WorkspaceButton,
  WorkspaceCard,
} from "@/components/workspace/records";
import { stateOptions } from "@/lib/nigerian-states";
import { businessShareUrl } from "@/lib/share";
import type { StorefrontSettings } from "@/lib/vendor-storefront";
import { ListingPhotoInput } from "./listing-photo-input";
import styles from "./storefront-editor.module.css";

function OpeningHours({ initial }: { initial: StorefrontSettings["hours"] }) {
  const [hours, setHours] = useState(initial);
  const id = useId();
  function update(
    index: number,
    patch: Partial<StorefrontSettings["hours"][number]>,
  ) {
    setHours((current) =>
      current.map((day, i) => (i === index ? { ...day, ...patch } : day)),
    );
  }
  return (
    <WorkspaceCard asChild>
      <section className={styles.panel} aria-labelledby={id}>
        <div className={styles.sectionHeader}>
          <h2 id={id}>Opening hours</h2>
          <span className={styles.timezone}>
            <Clock3 size={15} aria-hidden="true" />
            West Africa Time
          </span>
        </div>
        <p className={styles.hoursHint}>
          Use matching opening and closing times for 24-hour service. A closing
          time earlier than the opening time runs into the next day.
        </p>
        <input type="hidden" name="hours" value={JSON.stringify(hours)} />
        <div className={styles.schedule}>
          {hours.map((day, index) => (
            <div className={styles.day} key={day.day}>
              <span className={styles.dayName}>{day.day}</span>
              <label className={styles.check}>
                <Checkbox
                  aria-label={day.day + " open"}
                  checked={!day.closed}
                  onCheckedChange={(checked) =>
                    update(index, {
                      closed: checked !== true,
                      open: day.open || "09:00",
                      close: day.close || "18:00",
                    })
                  }
                />
                {day.closed ? "Closed" : "Open"}
              </label>
              {!day.closed && (
                <div className={styles.times}>
                  <Input
                    type="time"
                    required
                    aria-label={day.day + " opening time"}
                    value={day.open}
                    onChange={(e) =>
                      update(index, { open: e.currentTarget.value })
                    }
                  />
                  <span>to</span>
                  <Input
                    type="time"
                    required
                    aria-label={day.day + " closing time"}
                    value={day.close}
                    onChange={(e) =>
                      update(index, { close: e.currentTarget.value })
                    }
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </WorkspaceCard>
  );
}

type EditorProps = {
  workspaceId: string;
  businessName: string;
  outletName: string;
  outletOpen: boolean;
  storefront: StorefrontSettings;
};
type Feedback = { text: string; error?: boolean; forSave?: boolean };

export function StorefrontEditor({
  workspaceId,
  businessName,
  outletName,
  outletOpen,
  storefront,
}: EditorProps) {
  const [saved, setSaved] = useState(storefront);
  const [formVersion, setFormVersion] = useState(storefront.version);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>({ text: "" });
  const [shareStatus, setShareStatus] = useState("");
  const publicPath = "/business/" + saved.slug;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const intent =
      submitter instanceof HTMLButtonElement ? submitter.value : "save";
    const data =
      intent === "unpublish"
        ? new FormData()
        : new FormData(event.currentTarget);
    data.set("intent", intent);
    data.set("workspaceId", workspaceId);
    data.set("version", String(saved.version));
    setFeedback({ text: "" });
    startTransition(async () => {
      try {
        const result = await saveStorefrontAction(data);
        if (!result.ok) {
          setFeedback({
            text: result.error,
            error: true,
            forSave: intent === "save",
          });
          return;
        }
        setSaved(result.storefront);
        if (intent !== "unpublish") setFormVersion(result.storefront.version);
        setShareStatus("");
        const messages: Record<string, string> = {
          save: result.storefront.published
            ? "Storefront updated."
            : "Draft saved.",
          publish: "Storefront published.",
          unpublish: "Storefront unpublished.",
        };
        setFeedback({ text: messages[intent], forSave: intent === "save" });
      } catch {
        setFeedback({
          text: "Couldn’t save your storefront. Please try again.",
          error: true,
          forSave: intent === "save",
        });
      }
    });
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        businessShareUrl(saved.slug, window.location.origin),
      );
      setShareStatus("Storefront link copied.");
    } catch {
      setShareStatus(
        "Open your storefront and copy the address from your browser.",
      );
    }
  }
  const notice = feedback.text && (
    <p
      className={styles.feedback}
      role={feedback.error ? "alert" : "status"}
      data-error={!!feedback.error}
    >
      {feedback.text}
    </p>
  );
  return (
    <form
      className={styles.editor}
      onSubmit={submit}
      onChange={() => setFeedback({ text: "" })}
    >
      <fieldset className={styles.fields} disabled={pending} key={formVersion}>
        <legend className="sr-only">Storefront details</legend>
        <WorkspaceCard asChild>
          <section className={styles.panel} aria-label="Kitchen profile">
            <h2>Kitchen profile</h2>
            <ListingPhotoInput
              name="coverPhoto"
              label="Cover photo"
              initialPhoto={saved.coverPhoto}
            />
            <WorkspaceTextarea
              label="Kitchen story"
              name="story"
              defaultValue={saved.story}
              maxLength={2400}
              rows={4}
              placeholder="Tell customers what you cook and what makes your kitchen special."
            />
            <div className={styles.location}>
              <WorkspaceSelect
                label="State or FCT"
                name="city"
                defaultValue={saved.city}
              >
                <option value="">Select a state</option>
                {stateOptions.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </WorkspaceSelect>
              <WorkspaceInput
                label="Neighbourhood"
                name="neighbourhood"
                defaultValue={saved.neighbourhood}
                maxLength={120}
                placeholder="e.g. Wuse 2"
              />
            </div>
            <WorkspaceInput
              label="Public pickup address"
              name="pickupAddress"
              hint="Optional. Customers see this address when ordering for pickup."
              defaultValue={saved.pickupAddress ?? ""}
              maxLength={240}
            />
          </section>
        </WorkspaceCard>
        <OpeningHours initial={saved.hours} />
        <div className={styles.saveRow}>
          <WorkspaceButton variant="primary" type="submit" value="save">
            {pending
              ? "Saving…"
              : saved.published
                ? "Save changes"
                : "Save draft"}
          </WorkspaceButton>
          {feedback.forSave && notice}
        </div>
      </fieldset>
      <WorkspaceCard asChild>
        <aside aria-label="Storefront visibility" className={styles.visibility}>
          <div className={styles.sectionHeader}>
            <span className={styles.icon}>
              <Store size={19} aria-hidden="true" />
            </span>
            <StatusPill tone={saved.published ? "success" : "neutral"}>
              {saved.published ? "Published" : "Draft"}
            </StatusPill>
          </div>
          <h2>{businessName}</h2>
          <p className={styles.outlet}>{outletName}</p>
          {!outletOpen && (
            <p className={styles.paused}>
              Pickup orders are paused.{" "}
              <Link href="/vendor/settings">Open your outlet in Settings</Link>
            </p>
          )}
          <p>
            {saved.published
              ? "Customers can discover your kitchen and share its menu."
              : "Add your state, neighbourhood and at least one dish to publish your kitchen on OpenBuka."}
          </p>
          {saved.published ? (
            <>
              <div className={styles.links}>
                <Link
                  className="ob-action ob-action--primary"
                  href={publicPath}
                  target="_blank"
                  rel="noreferrer"
                >
                  View storefront <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                <WorkspaceButton onClick={copyLink}>
                  <Copy size={15} aria-hidden="true" /> Copy link
                </WorkspaceButton>
              </div>
              <span className={styles.shareStatus} role="status">
                {shareStatus}
              </span>
              <WorkspaceButton
                variant="quiet"
                type="submit"
                value="unpublish"
                formNoValidate
                disabled={pending}
              >
                Unpublish storefront
              </WorkspaceButton>
            </>
          ) : (
            <WorkspaceButton
              variant="secondary"
              type="submit"
              value="publish"
              disabled={pending}
            >
              Publish storefront <ArrowUpRight size={15} aria-hidden="true" />
            </WorkspaceButton>
          )}
          <div className={styles.menu}>
            <h3>Menu &amp; dish photos</h3>
            <p>
              Add or edit a dish in Menu to set its photo, price and
              availability.
            </p>
            <Link href="/vendor/menu">
              Manage menu <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {!feedback.forSave && notice}
        </aside>
      </WorkspaceCard>
    </form>
  );
}
