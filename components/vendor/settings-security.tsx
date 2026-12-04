"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Check, LockKeyhole, ShieldCheck } from "lucide-react";
import {
  saveVendorPasswordAction,
  submitVendorVerificationAction,
} from "@/app/vendor/settings-actions";
import { Checkbox } from "@/components/ui/checkbox";
import {
  WorkspaceInput,
  WorkspacePassword,
  WorkspaceSelect,
} from "@/components/workspace/fields";
import {
  WorkspaceButton,
  WorkspaceCard,
  StatusPill,
} from "@/components/workspace/records";
import {
  SETTINGS_UPLOAD_MAX_BYTES,
  VERIFICATION_DOCUMENT_TYPES,
  type SettingsActionResult,
  type VendorSettings,
} from "@/lib/vendor-settings";
import styles from "./settings-security.module.css";

type Failure = Extract<SettingsActionResult, { ok: false }>;
type Feedback = { ok: true; message: string } | Failure;

function useSettingsForm() {
  const form = useRef<HTMLFormElement>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (pending || !feedback || feedback.ok) return;
    const target = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [role="alert"]',
    );
    target?.focus();
  }, [feedback, pending]);

  function save(
    action: (data: FormData) => Promise<SettingsActionResult>,
    data: FormData,
    success: string,
  ) {
    if (pending) return;
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await action(data);
        if (result.ok) {
          form.current?.reset();
          setFeedback({ ok: true, message: success });
        } else {
          setFeedback(result);
        }
      } catch {
        setFeedback({
          ok: false,
          error:
            "Couldn’t save your changes. Check your connection and try again.",
        });
      }
    });
  }
  return {
    form,
    feedback,
    setFeedback,
    pending,
    save,
    errors: feedback && !feedback.ok ? feedback.fieldErrors : undefined,
  };
}

function FormFeedback({ feedback }: { feedback: Feedback | null }) {
  if (!feedback) return null;
  return feedback.ok ? (
    <p className={styles.success} role="status">
      <Check size={15} aria-hidden="true" />
      {feedback.message}
    </p>
  ) : (
    <p className={styles.error} role="alert" tabIndex={-1}>
      {feedback.error}
    </p>
  );
}

export function VendorPasswordSettings({
  settings,
}: {
  settings: VendorSettings;
}) {
  const { form, feedback, setFeedback, pending, save, errors } =
    useSettingsForm();
  const titleId = useId();
  const { hasPassword } = settings;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    save(
      saveVendorPasswordAction,
      data,
      hasPassword ? "Password changed." : "Password set.",
    );
  }
  return (
    <WorkspaceCard asChild>
      <section className={styles.panel} aria-labelledby={titleId}>
        <header className={styles.header}>
          <span className={styles.icon}>
            <LockKeyhole size={21} aria-hidden="true" />
          </span>
          <div>
            <h2 id={titleId}>Account password</h2>
            <p>
              Use this password to confirm identity submissions in this preview.
              Vendor sign-in uses an email code.
            </p>
          </div>
        </header>
        <form
          ref={form}
          onSubmit={submit}
          onChange={() => setFeedback(null)}
          aria-busy={pending}
          noValidate
        >
          <fieldset disabled={pending} className={styles.fields}>
            <WorkspacePassword
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
              maxLength={128}
              required={hasPassword}
              hint={
                hasPassword
                  ? undefined
                  : "Leave this blank when setting your first password."
              }
              error={errors?.currentPassword}
            />
            <WorkspacePassword
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              required
              maxLength={128}
              hint="Use 12 to 128 characters."
              error={errors?.newPassword}
            />
            <WorkspacePassword
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              required
              maxLength={128}
              error={errors?.confirmPassword}
            />
          </fieldset>
          <div className={styles.footer}>
            <WorkspaceButton variant="primary" type="submit" disabled={pending}>
              {pending
                ? "Saving…"
                : hasPassword
                  ? "Change password"
                  : "Set password"}
            </WorkspaceButton>
            <FormFeedback feedback={feedback} />
          </div>
        </form>
      </section>
    </WorkspaceCard>
  );
}

const fileTypes = ["image/jpeg", "image/png", "application/pdf"];

export function VendorVerificationSettings({
  settings,
}: {
  settings: VendorSettings;
}) {
  const { form, feedback, setFeedback, pending, save, errors } =
    useSettingsForm();
  const titleId = useId();
  const consentId = useId();
  const submission = settings.verification;
  const verified = submission?.status === "verified";
  const statusHeading = useRef<HTMLHeadingElement>(null);
  const justSubmitted = useRef(false);
  useEffect(() => {
    if (submission && justSubmitted.current) {
      justSubmitted.current = false;
      statusHeading.current?.focus({ preventScroll: true });
    }
  }, [submission]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const document = data.get("document");
    if (
      document instanceof File &&
      document.size &&
      (document.size > SETTINGS_UPLOAD_MAX_BYTES ||
        (document.type &&
          document.type !== "application/octet-stream" &&
          !fileTypes.includes(document.type)))
    ) {
      const message = "Choose a JPG, PNG or PDF up to 768 KB.";
      setFeedback({
        ok: false,
        error: message,
        fieldErrors: { document: message },
      });
      return;
    }
    justSubmitted.current = true;
    save(
      submitVendorVerificationAction,
      data,
      "Verification details submitted.",
    );
  }
  return (
    <WorkspaceCard asChild>
      <section className={styles.panel} aria-labelledby={titleId}>
        <header className={styles.header}>
          <span className={styles.icon}>
            <ShieldCheck size={21} aria-hidden="true" />
          </span>
          <div>
            <h2 id={titleId} ref={statusHeading} tabIndex={-1}>
              Identity verification
            </h2>
            <p>
              {verified
                ? "This preview account has a previously approved identity check."
                : submission
                  ? "Your submission is saved for this preview session."
                  : "Use a sample document to try verification. Only the submission details are kept."}
            </p>
          </div>
          <StatusPill
            tone={verified ? "success" : submission ? "info" : "neutral"}
          >
            {verified ? "Verified" : submission ? "Submitted" : "Not started"}
          </StatusPill>
        </header>
        {submission ? (
          <>
            <dl className={styles.receipt}>
              <div>
                <dt>Legal name</dt>
                <dd>{submission.legalName}</dd>
              </div>
              <div>
                <dt>Document type</dt>
                <dd>{submission.documentType}</dd>
              </div>
              <div>
                <dt>Submitted on</dt>
                <dd>
                  <time dateTime={submission.submittedAt}>
                    {new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "long",
                      timeZone: "Africa/Lagos",
                    }).format(new Date(submission.submittedAt))}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Reference</dt>
                <dd>{submission.reference}</dd>
              </div>
            </dl>
            {!verified && (
              <p className={styles.receiptNote}>
                Identity review will be available when the verification service
                is connected.
              </p>
            )}
          </>
        ) : (
          <form
            ref={form}
            onSubmit={submit}
            onChange={() => setFeedback(null)}
            aria-busy={pending}
            noValidate
          >
            <fieldset disabled={pending} className={styles.fields}>
              <WorkspaceInput
                label="Full legal name"
                name="legalName"
                autoComplete="name"
                maxLength={160}
                required
                defaultValue={[
                  settings.profile.firstName,
                  settings.profile.lastName,
                ]
                  .filter(Boolean)
                  .join(" ")}
                error={errors?.legalName}
              />
              <WorkspaceSelect
                label="Document type"
                name="documentType"
                required
                defaultValue=""
                error={errors?.documentType}
              >
                <option value="" disabled>
                  Choose a document type
                </option>
                {VERIFICATION_DOCUMENT_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </WorkspaceSelect>
              <WorkspaceInput
                type="file"
                name="document"
                label="Sample identity document"
                required
                accept={fileTypes.join(",")}
                className={styles.file}
                hint="JPG, PNG or PDF, up to 768 KB."
                error={errors?.document}
              />
              {settings.hasPassword && (
                <WorkspacePassword
                  label="Current password"
                  name="currentPassword"
                  autoComplete="current-password"
                  required
                  error={errors?.currentPassword}
                />
              )}
              <div>
                <label className={styles.consent} htmlFor={consentId}>
                  <Checkbox
                    id={consentId}
                    name="consent"
                    value="on"
                    required
                    disabled={pending}
                    aria-invalid={!!errors?.consent}
                    aria-describedby={
                      errors?.consent ? consentId + "-error" : undefined
                    }
                  />
                  <span>
                    I agree to submit these details for identity verification.
                  </span>
                </label>
                {errors?.consent && (
                  <p id={consentId + "-error"} className={styles.error}>
                    {errors.consent}
                  </p>
                )}
              </div>
            </fieldset>
            <div className={styles.footer}>
              <WorkspaceButton
                variant="primary"
                type="submit"
                disabled={pending}
              >
                {pending ? "Submitting…" : "Submit verification"}
              </WorkspaceButton>
              <FormFeedback feedback={feedback} />
            </div>
          </form>
        )}
      </section>
    </WorkspaceCard>
  );
}
