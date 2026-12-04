"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { ImagePlus, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { WorkspaceButton } from "@/components/workspace/records";
import { listingPhotoTypes, prepareListingPhoto } from "@/lib/listing-photo";
import styles from "./listing-photo-input.module.css";

export function ListingPhotoInput({
  name,
  label,
  initialPhoto,
  error,
}: {
  name: string;
  label: string;
  initialPhoto?: string | null;
  error?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef(0);
  const [draft, setDraft] = useState<string>();
  const [preparing, setPreparing] = useState(false);
  const [fileError, setFileError] = useState("");
  const preview = draft ?? initialPhoto;
  const message = fileError || error;

  async function select(file: File, control: HTMLInputElement) {
    const request = ++selection.current;
    control.value = "";
    control.setCustomValidity("Wait for the photo to finish preparing.");
    setPreparing(true);
    setFileError("");
    try {
      const photo = await prepareListingPhoto(file);
      if (selection.current !== request || input.current !== control) return;
      setDraft(photo);
      control.setCustomValidity("");
    } catch (cause) {
      if (selection.current !== request || input.current !== control) return;
      const text =
        cause instanceof Error ? cause.message : "Choose another photo.";
      control.setCustomValidity(text);
      setFileError(text);
    } finally {
      if (selection.current === request && input.current === control)
        setPreparing(false);
    }
  }

  return (
    <div className={styles.field}>
      <label id={id + "-label"} htmlFor={id} className="ob-field-label">
        {label}
      </label>
      <div className={styles.control}>
        <div className={styles.preview}>
          {preview ? (
            <Image
              src={preview}
              alt={label + " preview"}
              width={100}
              height={76}
              unoptimized
            />
          ) : (
            <ImagePlus size={23} strokeWidth={1.5} aria-hidden="true" />
          )}
        </div>
        <div>
          <div className={styles.actions}>
            <Input
              id={id}
              ref={input}
              type="file"
              className={styles.file}
              data-field={name}
              accept={listingPhotoTypes.join(",")}
              aria-labelledby={id + "-label"}
              aria-invalid={message ? true : undefined}
              aria-describedby={
                id + "-hint" + (message ? " " + id + "-error" : "")
              }
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void select(file, event.currentTarget);
              }}
            />
            <label htmlFor={id} className={styles.choose}>
              <Upload size={14} aria-hidden="true" />
              {preview ? "Replace photo" : "Choose photo"}
            </label>
            {(preview || fileError || preparing) && (
              <WorkspaceButton
                variant="quiet"
                onClick={() => {
                  ++selection.current;
                  input.current?.setCustomValidity("");
                  if (!fileError && !preparing) setDraft("");
                  setFileError("");
                  setPreparing(false);
                  input.current?.focus();
                }}
              >
                {fileError || preparing ? "Discard selection" : "Remove photo"}
              </WorkspaceButton>
            )}
          </div>
          <p className={styles.hint} id={id + "-hint"} aria-live="polite">
            {preparing ? "Preparing photo…" : "JPG, PNG or WebP, up to 5 MB."}
          </p>
        </div>
      </div>
      {draft !== undefined && <input type="hidden" name={name} value={draft} />}
      {message && (
        <p role="alert" id={id + "-error"} className={styles.error}>
          {message}
        </p>
      )}
    </div>
  );
}
