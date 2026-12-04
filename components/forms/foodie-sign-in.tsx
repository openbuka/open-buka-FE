"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  cancelFoodieCode,
  requestFoodieCode,
  verifyFoodieCode,
  type FoodieAuthState,
} from "@/app/sign-in/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import styles from "./foodie-sign-in.module.css";

type Challenge = { email: string; resendAt: number };
type FormState = FoodieAuthState & { resent?: boolean };

function ResendButton({ resendAt, busy }: { resendAt: number; busy: boolean }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(timer);
  }, [resendAt]);

  return (
    <Button type="submit" variant="link" disabled={busy || seconds !== 0}>
      Resend code{seconds ? ` in ${seconds}s` : ""}
    </Button>
  );
}

export function FoodieSignInForm({
  challenge,
}: {
  challenge: Challenge | null;
}) {
  const [email, setEmail] = useState(challenge?.email ?? "");
  const [state, submit, pending] = useActionState(
    async (previous: FormState, data: FormData): Promise<FormState> => {
      switch (data.get("intent")) {
        case "change":
          await cancelFoodieCode();
          return {};
        case "verify":
          return verifyFoodieCode(previous, data);
        case "resend": {
          const result = await requestFoodieCode(previous, data);
          return { ...result, resent: Boolean(result.email) };
        }
        default:
          return requestFoodieCode(previous, data);
      }
    },
    {},
  );

  if (!challenge) {
    const fieldError = state.fieldErrors?.email;
    return (
      <>
        <h2>Sign in with email</h2>
        <p>We’ll email you a six-digit code to sign in.</p>
        <form className="stack-form" action={submit} noValidate>
          <Field data-invalid={!!fieldError}>
            <FieldLabel htmlFor="foodie-email">Email address</FieldLabel>
            <Input
              id="foodie-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={pending}
              aria-invalid={!!fieldError}
              aria-describedby={fieldError ? "foodie-email-error" : undefined}
            />
            <FieldError id="foodie-email-error">{fieldError}</FieldError>
          </Field>
          <FieldError>{state.error || state.fieldErrors?.code}</FieldError>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending code…" : "Send sign-in code"}
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
        </form>
      </>
    );
  }

  const codeError = state.fieldErrors?.code;
  return (
    <>
      <h2>Check your email</h2>
      <p className={styles.address} aria-live="polite">
        {state.resent
          ? "We sent a new code to "
          : "Enter the six-digit code sent to "}
        <strong>{challenge.email}</strong>.
      </p>
      <form className="stack-form" action={submit}>
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="email" value={challenge.email} />
        <Field data-invalid={!!codeError}>
          <FieldLabel htmlFor="foodie-code">Sign-in code</FieldLabel>
          <Input
            key={challenge.resendAt}
            className={styles.code}
            id="foodie-code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            required
            autoFocus
            readOnly={pending}
            aria-invalid={!!codeError}
            aria-describedby={codeError ? "foodie-code-error" : undefined}
          />
          <FieldError id="foodie-code-error">{codeError}</FieldError>
        </Field>
        <FieldError>{state.error || state.fieldErrors?.email}</FieldError>
        <Button type="submit" disabled={pending}>
          Verify and sign in <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
      <div className={styles.alternatives}>
        <form action={submit}>
          <input type="hidden" name="intent" value="resend" />
          <input type="hidden" name="email" value={challenge.email} />
          <ResendButton
            resendAt={state.resendAt ?? challenge.resendAt}
            busy={pending}
          />
        </form>
        <form action={submit}>
          <input type="hidden" name="intent" value="change" />
          <Button type="submit" variant="link" disabled={pending}>
            Change email
          </Button>
        </form>
      </div>
    </>
  );
}
