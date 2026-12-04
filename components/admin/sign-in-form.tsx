"use client";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { adminSignIn } from "@/app/admin/auth-actions";
import {
  WorkspaceInput,
  WorkspacePassword,
} from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import styles from "./sign-in.module.css";

export function AdminSignInForm() {
  const [state, action, pending] = useActionState(adminSignIn, {
    error: "",
    email: "",
  });
  return (
    <form action={action} className={styles.form}>
      <WorkspaceInput
        label="Work email"
        name="email"
        type="email"
        defaultValue={state.email}
        autoComplete="username"
        autoCapitalize="none"
        placeholder="name@example.com"
        maxLength={254}
        required
      />
      <WorkspacePassword
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        maxLength={128}
        required
      />
      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}
      <WorkspaceButton type="submit" variant="primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </WorkspaceButton>
    </form>
  );
}
