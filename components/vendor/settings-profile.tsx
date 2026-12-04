"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Camera } from "lucide-react";
import {
  saveVendorPhotoAction,
  saveVendorProfileAction,
} from "@/app/vendor/settings-actions";
import {
  WorkspaceInput,
  WorkspacePhone,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/workspace/fields";
import { WorkspaceButton, WorkspaceCard } from "@/components/workspace/records";
import {
  PROFILE_GENDERS,
  type VendorProfile,
  type VendorSettings,
} from "@/lib/vendor-settings";
import { countryNames } from "@/lib/country-names";
import { phoneDraftFromValue, type PhoneDraft } from "@/lib/phone-number";
import { VendorProfileAvatar } from "./profile-avatar";
import { VerifiedAccountBadge } from "./verified-account-badge";
import styles from "./settings-profile.module.css";

const photoFormats = ["image/jpeg", "image/png", "image/webp"];

async function preparePhoto(file: File) {
  if (!photoFormats.includes(file.type))
    throw new Error("Choose a JPG, PNG or WebP image.");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("Choose a photo smaller than 5 MB.");

  const source = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = source;
    await image.decode().catch(() => {
      throw new Error("This photo could not be opened. Choose another image.");
    });
    const edge = Math.min(image.naturalWidth, image.naturalHeight);
    if (edge < 1) throw new Error("Choose a photo with a visible image.");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(edge, 512);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process this photo.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      image,
      (image.naturalWidth - edge) / 2,
      (image.naturalHeight - edge) / 2,
      edge,
      edge,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88),
    );
    if (!blob) throw new Error("Your browser could not prepare this photo.");
    return new File([blob], "profile.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(source);
  }
}

type PhotoDraft = { file: File; url: string; version: number };

function ProfilePhoto({ settings }: { settings: VendorSettings }) {
  const profileName = [settings.profile.firstName, settings.profile.lastName]
    .filter(Boolean)
    .join(" ");
  const fileInput = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  const pickButton = useRef<HTMLButtonElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<PhotoDraft>();
  const [feedback, setFeedback] = useState({ message: "", error: false });
  const [preparing, setPreparing] = useState(false);
  const [saving, startSave] = useTransition();
  const busy = preparing || saving;
  const preview = draft?.url;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  useEffect(() => {
    if (draft) saveButton.current?.focus({ preventScroll: true });
  }, [draft]);

  async function choose(file?: File) {
    if (!file) return;
    setFeedback({ message: "", error: false });
    setPreparing(true);
    try {
      const photo = await preparePhoto(file);
      if (!mounted.current) return;
      setDraft({
        file: photo,
        url: URL.createObjectURL(photo),
        version: settings.photoVersion,
      });
    } catch (error) {
      setFeedback({
        message:
          error instanceof Error
            ? error.message
            : "Choose another photo and try again.",
        error: true,
      });
    } finally {
      setPreparing(false);
    }
  }

  function cancel() {
    setDraft(undefined);
    setFeedback({ message: "", error: false });
    requestAnimationFrame(() =>
      pickButton.current?.focus({ preventScroll: true }),
    );
  }

  function save() {
    if (!draft || busy) return;
    const data = new FormData();
    data.set("version", String(draft.version));
    data.set("photo", draft.file);
    setFeedback({ message: "", error: false });
    startSave(async () => {
      try {
        const result = await saveVendorPhotoAction(data);
        if (!result.ok) {
          setFeedback({ message: result.error, error: true });
          return;
        }
        setDraft(undefined);
        setFeedback({
          message: "Profile photo updated.",
          error: false,
        });
        requestAnimationFrame(() =>
          pickButton.current?.focus({ preventScroll: true }),
        );
      } catch {
        setFeedback({
          message: "Couldn’t save your photo. Try again.",
          error: true,
        });
      }
    });
  }

  return (
    <section className={styles.photoSection} aria-label="Profile photo">
      <div className={styles.photoRow}>
        <button
          ref={pickButton}
          className={styles.photoPreview}
          type="button"
          aria-label="Choose profile photo"
          disabled={busy || !!draft}
          onClick={() => fileInput.current?.click()}
        >
          <VendorProfileAvatar settings={settings} preview={preview} />
          <span className={styles.camera}>
            <Camera size={13} aria-hidden="true" />
          </span>
        </button>
        <div className={styles.photoLabel}>
          <h2>
            <span>{profileName || "Profile photo"}</span>
            <VerifiedAccountBadge verification={settings.verification} />
          </h2>
          <p>
            {draft
              ? "Save this photo to use it on your account."
              : "JPG, PNG or WebP, up to 5 MB."}
          </p>
        </div>
        <input
          ref={fileInput}
          type="file"
          hidden
          aria-label="Profile photo file"
          accept={photoFormats.join(",")}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void choose(file);
          }}
        />
        {draft && (
          <div className={styles.photoActions} aria-busy={busy}>
            <WorkspaceButton
              ref={saveButton}
              variant="primary"
              disabled={busy}
              onClick={save}
            >
              {saving ? "Saving…" : "Save photo"}
            </WorkspaceButton>
            <WorkspaceButton variant="quiet" onClick={cancel} disabled={busy}>
              Cancel
            </WorkspaceButton>
          </div>
        )}
      </div>
      <p
        className={styles.feedback}
        data-error={feedback.error}
        role="status"
        aria-live="polite"
      >
        {preparing ? "Preparing photo…" : feedback.message}
      </p>
    </section>
  );
}

export function VendorSettingsProfile({
  settings,
  signInEmail,
}: {
  settings: VendorSettings;
  signInEmail: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<{
    values: VendorProfile;
    version: number;
    phone?: PhoneDraft;
  }>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState({ message: "", error: false });
  const [saving, startSave] = useTransition();
  const values = draft?.values ?? settings.profile;
  const savedPhone = phoneDraftFromValue(values.phone, values.phoneCountry);
  const phone = draft?.phone ?? {
    ...savedPhone,
    country: values.phoneCountry ?? savedPhone.country,
  };

  useEffect(() => {
    if (!saving && feedback.error && Object.keys(fields).length)
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [fields, saving, feedback.error]);

  function clearFeedback(name: keyof VendorProfile) {
    if (fields[name])
      setFields((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
    setFeedback({ message: "", error: false });
  }
  function bind(name: keyof VendorProfile) {
    return {
      name,
      value: values[name],
      error: fields[name],
      onChange: (
        event: React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => {
        const next = event.target.value;
        setDraft((current) => ({
          ...current,
          version: current?.version ?? settings.profileVersion,
          values: { ...(current?.values ?? settings.profile), [name]: next },
        }));
        clearFeedback(name);
      },
    };
  }
  function discard() {
    setDraft(undefined);
    setFields({});
    setFeedback({ message: "Saved details restored.", error: false });
    form.current
      ?.querySelector<HTMLInputElement>('[name="firstName"]')
      ?.focus();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    data.set("phoneCountry", phone.country);
    data.set("version", String(draft?.version ?? settings.profileVersion));
    setFields({});
    setFeedback({ message: "", error: false });
    startSave(async () => {
      try {
        const result = await saveVendorProfileAction(data);
        if (result.ok) {
          setDraft(undefined);
          setFeedback({ message: "Profile saved.", error: false });
        } else {
          setFields(result.fieldErrors ?? {});
          setFeedback({ message: result.error, error: true });
        }
      } catch {
        setFeedback({
          message: "Couldn’t save these details. Try again.",
          error: true,
        });
      }
    });
  }

  return (
    <WorkspaceCard className={styles.profile}>
      <ProfilePhoto settings={settings} />
      <form ref={form} onSubmit={submit} noValidate>
        <fieldset disabled={saving} className={styles.section}>
          <legend>
            <span>Personal details</span>
          </legend>
          <div className={styles.grid}>
            <WorkspaceInput
              {...bind("firstName")}
              label="First name"
              autoComplete="given-name"
              required
              maxLength={80}
            />
            <WorkspaceInput
              {...bind("lastName")}
              label="Last name"
              autoComplete="family-name"
              required
              maxLength={80}
            />
            <WorkspaceInput
              {...bind("email")}
              label="Contact email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              hint={`You sign in with ${signInEmail}.`}
            />
            <WorkspacePhone
              name="phone"
              value={phone}
              error={fields.phone}
              onValueChange={(phone) => {
                setDraft((current) => ({
                  version: current?.version ?? settings.profileVersion,
                  values: current?.values ?? settings.profile,
                  phone,
                }));
                clearFeedback("phone");
              }}
              label="Mobile number"
              required
              maxLength={40}
            />
            <WorkspaceSelect
              {...bind("gender")}
              label="Gender"
              autoComplete="sex"
            >
              <option value="">Select gender</option>
              {PROFILE_GENDERS.filter(Boolean).map((gender) => (
                <option key={gender}>{gender}</option>
              ))}
            </WorkspaceSelect>
            <WorkspaceInput
              label="Account ID"
              value={settings.accountId}
              readOnly
              className={styles.readonly}
            />
          </div>
        </fieldset>
        <fieldset disabled={saving} className={styles.section}>
          <legend>
            <span>Address and tax details</span>
          </legend>
          <div className={styles.grid}>
            <WorkspaceInput
              {...bind("taxId")}
              label="Tax identification number"
              maxLength={60}
            />
            <WorkspaceSelect
              {...bind("taxCountry")}
              label="Tax identification country"
              required={Boolean(values.taxId.trim())}
            >
              <option value="">Select a country</option>
              {values.taxCountry &&
                !countryNames.includes(values.taxCountry) && (
                  <option>{values.taxCountry}</option>
                )}
              {countryNames.map((country) => (
                <option key={country}>{country}</option>
              ))}
            </WorkspaceSelect>
            <div className={styles.full}>
              <WorkspaceTextarea
                {...bind("address")}
                label="Residential address"
                autoComplete="street-address"
                rows={2}
                maxLength={500}
              />
            </div>
          </div>
        </fieldset>
        <div className={styles.footer}>
          <p
            className={styles.feedback}
            data-error={feedback.error}
            role="status"
          >
            {feedback.message}
          </p>
          <div className={styles.formActions}>
            {draft && (
              <WorkspaceButton
                variant="quiet"
                disabled={saving}
                onClick={discard}
              >
                Discard changes
              </WorkspaceButton>
            )}
            <WorkspaceButton
              type="submit"
              variant="primary"
              disabled={saving || !draft}
            >
              {saving ? "Saving…" : "Save changes"}
            </WorkspaceButton>
          </div>
        </div>
      </form>
    </WorkspaceCard>
  );
}
