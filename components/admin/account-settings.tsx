"use client";

import { KeyRound, UserRound } from "lucide-react";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import {
  saveAdminPassword,
  saveAdminProfile,
} from "@/app/admin/account-actions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  WorkspaceInput,
  WorkspacePassword,
} from "@/components/workspace/fields";
import { WorkspaceButton, WorkspaceCard } from "@/components/workspace/records";
import styles from "./account-settings.module.css";

type Feedback = { success?: string; error?: string };
type Profile = { name: string; email: string };

function SettingsForm({
  save,
  submitLabel,
  onSaved,
  children,
}: {
  save: (previous: Feedback, data: FormData) => Promise<Feedback>;
  submitLabel: string;
  onSaved?: () => void;
  children: ReactNode;
}) {
  const [feedback, setFeedback] = useState<Feedback>({});
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setFeedback({});
    startTransition(async () => {
      const result = await save({}, data);
      if (result.success) {
        form.reset();
        onSaved?.();
      }
      setFeedback(result);
    });
  }

  return (
    <form
      onSubmit={submit}
      aria-busy={pending}
      onChange={() => setFeedback({})}
    >
      <fieldset className={styles.fields} disabled={pending}>
        {children}
      </fieldset>
      <footer className={styles.footer}>
        <WorkspaceButton variant="primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </WorkspaceButton>
        {feedback.error && (
          <p className={styles.error} role="alert">
            {feedback.error}
          </p>
        )}
        {feedback.success && (
          <p className={styles.success} role="status">
            {feedback.success}
          </p>
        )}
      </footer>
    </form>
  );
}

export function AdminAccountSettings({ name, email }: Profile) {
  const [profile, setProfile] = useState<Partial<Profile>>({});
  const draftEmail = profile.email ?? email;
  const changingEmail = draftEmail.trim().toLowerCase() !== email.toLowerCase();

  return (
    <Tabs defaultValue="profile" className={styles.settings}>
      <TabsList className={styles.tabs} aria-label="Account settings">
        <TabsTrigger value="profile" className={styles.tab}>
          <UserRound size={16} aria-hidden="true" /> Profile
        </TabsTrigger>
        <TabsTrigger value="password" className={styles.tab}>
          <KeyRound size={16} aria-hidden="true" /> Password
        </TabsTrigger>
      </TabsList>

      <TabsContent value="profile">
        <WorkspaceCard className={styles.card}>
          <h2>Profile details</h2>
          <SettingsForm
            save={saveAdminProfile}
            submitLabel="Save profile"
            onSaved={() => setProfile({})}
          >
            <WorkspaceInput
              label="Display name"
              name="name"
              autoComplete="name"
              maxLength={80}
              value={profile.name ?? name}
              onChange={(event) =>
                setProfile({ ...profile, name: event.target.value })
              }
            />
            <WorkspaceInput
              label="Work email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              maxLength={254}
              required
              value={draftEmail}
              onChange={(event) =>
                setProfile({ ...profile, email: event.target.value })
              }
              hint="Use this email to sign in."
            />
            {changingEmail && (
              <WorkspacePassword
                label="Current password"
                name="currentPassword"
                autoComplete="current-password"
                required
                maxLength={128}
                hint="Confirm your password to change your sign-in email."
              />
            )}
          </SettingsForm>
        </WorkspaceCard>
      </TabsContent>

      <TabsContent value="password">
        <WorkspaceCard className={styles.card}>
          <h2>Change password</h2>
          <SettingsForm save={saveAdminPassword} submitLabel="Change password">
            <WorkspacePassword
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
              maxLength={128}
              required
            />
            <WorkspacePassword
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              minLength={6}
              maxLength={128}
              hint="Use 6 to 128 characters."
              required
            />
            <WorkspacePassword
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              minLength={6}
              maxLength={128}
              required
            />
          </SettingsForm>
        </WorkspaceCard>
      </TabsContent>
    </Tabs>
  );
}
