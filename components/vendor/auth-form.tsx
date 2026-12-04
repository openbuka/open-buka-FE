"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CircleCheck, FlaskConical } from "lucide-react";
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { WorkspaceInput } from "@/components/workspace/fields";
import { VendorSignOutButton } from "./sign-out-button";
import {
  openVendorWorkspace,
  requestVendorCode,
  signOutVendor,
  verifyVendorCode,
} from "@/app/vendor/actions";
import {
  PREVIEW_CODE,
  PREVIEW_EMAIL,
  VENDOR_ROLES,
  VENDOR_TYPES,
  type VendorAuthState,
  type VendorRole,
  type VendorType,
  type VendorWorkspace,
} from "@/lib/vendor-auth-types";
import styles from "./auth.module.css";

const types: Record<
  VendorType,
  { label: string; detail: string; singular: string }
> = {
  restaurant: {
    label: VENDOR_TYPES["restaurant"],
    detail: "Teams, orders, menu and finance.",
    singular: "Restaurant",
  },
  "home-cook": {
    label: VENDOR_TYPES["home-cook"],
    detail: "A personal kitchen selling daily meals.",
    singular: "Home cook",
  },
  "soup-vendor": {
    label: VENDOR_TYPES["soup-vendor"],
    detail: "Soups and portions made to order.",
    singular: "Soup vendor",
  },
  caterer: {
    label: VENDOR_TYPES["caterer"],
    detail: "Event menus and bulk food orders.",
    singular: "Caterer",
  },
  "food-brand": {
    label: VENDOR_TYPES["food-brand"],
    detail: "Packaged foods and branded products.",
    singular: "Food brand",
  },
};
const roles: Record<VendorRole, { label: string; detail: string }> = {
  management: {
    label: VENDOR_ROLES["management"],
    detail: "Admin · Manager · Executive",
  },
  waiter: {
    label: VENDOR_ROLES["waiter"],
    detail: "Table service and order taking",
  },
  "order-desk": {
    label: VENDOR_ROLES["order-desk"],
    detail: "Customer and order operations",
  },
  kitchen: {
    label: VENDOR_ROLES["kitchen"],
    detail: "Preparation and fulfilment",
  },
  catalogue: {
    label: VENDOR_ROLES["catalogue"],
    detail: "Menu and availability",
  },
  finance: { label: VENDOR_ROLES["finance"], detail: "Sales and expenditure" },
};
type AuthMode = "sign-in" | "register";
const stages = {
  vendorType: {
    title: ["Your kitchen,", "ready for orders."],
    body: "Manage service, orders and growth in one place.",
  },
  role: {
    title: ["The right view", "for every role."],
    body: "Give each team member the work that belongs to them.",
  },
  email: {
    title: ["Welcome back to", "your workspace."],
    body: "A workspace for the people and orders you serve.",
  },
  verification: {
    title: ["One quick check.", "Then you’re in."],
    body: "Try email verification with a six-digit preview code.",
  },
  workspace: {
    title: ["Pick up where", "your team left off."],
    body: "Choose the outlet you’re working from for today’s service.",
  },
};

type AuthStep = keyof typeof stages;
const flows: Record<AuthMode, readonly AuthStep[]> = {
  register: ["vendorType", "role", "email", "verification", "workspace"],
  "sign-in": ["email", "verification", "workspace"],
};

function AuthLayout({
  mode,
  step,
  context,
  title,
  description,
  children,
}: {
  mode: AuthMode;
  step: AuthStep;
  context: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step) {
      heading.current?.focus();
      previousStep.current = step;
    }
  }, [step]);
  const stage =
    mode === "register" && step === "email"
      ? {
          title: ["Set up your", "vendor workspace."],
          body: "Set up the workspace your team will use.",
        }
      : stages[step];
  const flow = flows[mode];
  const position = flow.indexOf(step) + 1;
  const stepNumber = String(position).padStart(2, "0");
  const total = String(flow.length).padStart(2, "0");
  return (
    <div className={styles.layout}>
      <aside className={styles.brandPanel} aria-label="OpenBuka Vendor">
        <Link className={styles.brand} href="/" aria-label="OpenBuka home">
          <Image
            src="/logo-inverse.svg"
            width={172}
            height={44}
            alt=""
            loading="eager"
          />
        </Link>
        <span className={styles.context}>{context}</span>
        <div className={styles.story}>
          <span>Openbuka Vendor</span>
          <p className={styles.headline}>
            {stage.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
          <p className={styles.intro}>{stage.body}</p>
        </div>
        <div className={styles.progress} aria-hidden="true">
          <div>
            <i style={{ width: `${(position / flow.length) * 100}%` }} />
          </div>
          <span>
            {stepNumber} / {total} · VENDOR ACCESS
          </span>
          <span>© Openbuka 2026</span>
        </div>
      </aside>
      <main className={styles.main} id="main-content">
        <div className={styles.content}>
          <div className={styles.topline}>
            <span>
              Step {stepNumber} of {total}
            </span>
            <Link href="/contact">
              <span>Need help? </span>Contact support
            </Link>
          </div>
          <header className={styles.header}>
            <h1 tabIndex={-1} ref={heading}>
              {title}
            </h1>
            <p>{description}</p>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}

function Choice({
  value,
  label,
  detail,
  initials,
  compact = false,
}: {
  value: string;
  label: string;
  detail: string;
  initials?: string;
  compact?: boolean;
}) {
  const detailId = useId();
  return (
    <label
      className={styles.choice}
      data-compact={compact}
      data-outlet={!!initials}
    >
      {initials && (
        <span aria-hidden="true" className={styles.initials}>
          {initials}
        </span>
      )}
      <RadioGroupItem
        className={styles.radio}
        value={value}
        aria-label={label}
        aria-describedby={detailId}
      />
      <span className={styles.choiceText}>
        <strong>{label}</strong>
        <small id={detailId}>{detail}</small>
      </span>
    </label>
  );
}

function Submit({
  children,
  busy,
  disabled = false,
}: {
  children: ReactNode;
  busy?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="plain"
      className={styles.primary}
      disabled={disabled || pending}
    >
      {pending && busy ? busy : children}
      <ArrowRight size={17} aria-hidden="true" />
    </Button>
  );
}

function Back({
  onClick,
  label = "Back",
  disabled = false,
}: {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.back}
      onClick={onClick}
      disabled={disabled}
    >
      <ArrowLeft size={15} aria-hidden="true" />
      {label}
    </button>
  );
}

function AuthSwitch({ mode }: { mode: AuthMode }) {
  return (
    <p className={styles.switch}>
      {mode === "register" ? (
        <>
          Already have an account? <Link href="/vendor/sign-in">Sign in</Link>
        </>
      ) : (
        <>
          New to Openbuka? <Link href="/vendor/sign-up">Sign up</Link>
        </>
      )}
    </p>
  );
}

function PreviewNote({ children }: { children: ReactNode }) {
  return (
    <aside className={styles.note}>
      <FlaskConical size={18} aria-hidden="true" />
      <div>{children}</div>
    </aside>
  );
}

function RequestFields({
  mode,
  email,
  businessName,
  vendorType,
  role,
}: {
  mode: AuthMode;
  email?: string;
  businessName?: string;
  vendorType: VendorType;
  role: VendorRole;
}) {
  return (
    <>
      <input type="hidden" name="purpose" value={mode} />
      {mode === "register" && (
        <>
          <input type="hidden" name="vendorType" value={vendorType} />
          <input type="hidden" name="role" value={role} />
          {businessName !== undefined && (
            <input type="hidden" name="businessName" value={businessName} />
          )}
        </>
      )}
      {email !== undefined && (
        <input type="hidden" name="email" value={email} />
      )}
    </>
  );
}

function Verification({
  challengeId,
  onFinish,
  onBack,
  resend,
  resendPending,
  resendAt,
  requestFields,
  resendError,
}: {
  challengeId: string;
  onFinish: () => void;
  onBack: () => void;
  resend: (data: FormData) => void;
  resendPending: boolean;
  resendAt?: number;
  requestFields: ReactNode;
  resendError?: string;
}) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const verifyingRequest = useRef(false);
  // Validation errors return here. Success redirects and hides this Activity.
  const [state, verify, verifying] = useActionState(
    async (previous: VendorAuthState, data: FormData) => {
      verifyingRequest.current = true;
      const result = await verifyVendorCode(previous, data);
      verifyingRequest.current = false;
      return result;
    },
    {},
  );
  useLayoutEffect(
    () => () => {
      if (verifyingRequest.current) {
        verifyingRequest.current = false;
        onFinish();
      }
    },
    [onFinish],
  );
  const [code, setCode] = useState("");
  const [cursor, setCursor] = useState(0);
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil(((resendAt ?? 0) - Date.now()) / 1000)),
  );
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const until = resendAt ?? 0;
    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    if (until <= Date.now()) return;
    const timer = window.setInterval(() => {
      tick();
      if (Date.now() >= until) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);
  const error = state.fieldErrors?.code || state.error;
  return (
    <>
      <form action={verify} className={styles.form}>
        <input type="hidden" name="challengeId" value={challengeId} />
        <label htmlFor={inputId} className={styles.fieldLabel}>
          Verification code
        </label>
        <div className={styles.codeEntry} data-invalid={!!error}>
          <Input
            id={inputId}
            ref={input}
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            enterKeyHint="done"
            maxLength={6}
            pattern="[0-9]{6}"
            required
            value={code}
            aria-invalid={!!error}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, ""));
              setCursor(event.target.selectionStart ?? 0);
            }}
            onSelect={(event) =>
              setCursor(event.currentTarget.selectionStart ?? 0)
            }
          />
          <div className={styles.codeCells} aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <span
                key={index}
                data-current={index === Math.min(cursor, 5)}
                onPointerDown={(event) => {
                  event.preventDefault();
                  input.current?.focus();
                  const position = Math.min(index, code.length);
                  input.current?.setSelectionRange(
                    position,
                    Math.min(position + 1, code.length),
                  );
                  setCursor(position);
                }}
              >
                {code[index] || ""}
              </span>
            ))}
          </div>
        </div>
        {error && (
          <p id={errorId} className={styles.error} role="alert">
            {error}
          </p>
        )}
        <PreviewNote>
          <span id={hintId}>
            Preview code <strong>{PREVIEW_CODE}</strong>. This demo doesn’t send
            an email.
          </span>
        </PreviewNote>
        <div className={styles.actions}>
          <Submit busy="Verifying…" disabled={resendPending}>
            Verify and continue
          </Submit>
          <Back
            onClick={onBack}
            label="Change email"
            disabled={verifying || resendPending}
          />
        </div>
      </form>
      <form action={resend} className={styles.resend}>
        <input type="hidden" name="resend" value="true" />
        {requestFields}
        <button
          type="submit"
          className={styles.textButton}
          disabled={seconds > 0 || resendPending || verifying}
        >
          {resendPending
            ? "Requesting a code…"
            : seconds > 0
              ? `Resend code in ${seconds}s`
              : "Resend code"}
        </button>
        {resendError && (
          <p className={styles.error} role="alert">
            {resendError}
          </p>
        )}
      </form>
    </>
  );
}

export function VendorAuthForm({
  mode,
  notice,
}: {
  mode: AuthMode;
  notice?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const finish = useCallback(() => setAttempt((previous) => previous + 1), []);
  return (
    <VendorAuthSteps
      key={attempt}
      mode={mode}
      onFinish={finish}
      notice={notice}
    />
  );
}

function VendorAuthSteps({
  mode,
  onFinish,
  notice,
}: {
  mode: AuthMode;
  onFinish: () => void;
  notice?: string;
}) {
  const register = mode === "register";
  const [step, setStep] = useState<Exclude<AuthStep, "workspace">>(
    register ? "vendorType" : "email",
  );
  const [vendorType, setVendorType] = useState<VendorType>("restaurant");
  const [role, setRole] = useState<VendorRole>("management");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState<string>(PREVIEW_EMAIL);
  const [challenge, setChallenge] = useState<VendorAuthState>({});
  const [requestState, request, pending] = useActionState(
    async (prev: VendorAuthState, data: FormData) => {
      const next = await requestVendorCode(prev, data);
      if (next.challengeId && !next.error) {
        setChallenge(next);
        setStep("verification");
      }
      return next;
    },
    {},
  );
  const typeName = types[vendorType].singular;
  const content = {
    vendorType: {
      context: "Vendor sign-up",
      title: "What kind of vendor are you?",
      description:
        "Choose your business type to sign up as an OpenBuka vendor.",
    },
    role: {
      context: `${typeName} · Choose role`,
      title: "Which role are you signing up for?",
      description:
        "Choose the role that best describes your work in the business.",
    },
    email: {
      context: register
        ? `${typeName} · ${roles[role].label}`
        : "Vendor sign-in",
      title: register
        ? "Register your business"
        : "Sign in to your vendor workspace",
      description: register
        ? "Give your preview business a name and continue with the demo email."
        : "Continue with your work email to access your outlets.",
    },
    verification: {
      context: register
        ? `${typeName} · ${roles[role].label}`
        : "Vendor sign-in",
      title: "Verify your email",
      description: (
        <>
          Enter the six-digit preview code for <strong>{email}</strong>.
        </>
      ),
    },
  }[step];
  const mappedChoices = step === "vendorType" ? types : roles;
  return (
    <AuthLayout step={step} mode={mode} {...content}>
      {(step === "vendorType" || step === "role") && (
        <form
          key={step}
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            setStep(step === "vendorType" ? "role" : "email");
          }}
        >
          <RadioGroup
            aria-label={content.title}
            className={styles.choices}
            data-columns={step === "role"}
            value={step === "vendorType" ? vendorType : role}
            onValueChange={(value) =>
              step === "vendorType"
                ? setVendorType(value as VendorType)
                : setRole(value as VendorRole)
            }
          >
            {Object.entries(mappedChoices).map(([value, info]) => (
              <Choice
                key={value}
                value={value}
                label={info.label}
                detail={info.detail}
                compact={step === "role"}
              />
            ))}
          </RadioGroup>
          <div className={styles.actions}>
            <Submit>Continue</Submit>
            {step === "role" && <Back onClick={() => setStep("vendorType")} />}
          </div>
          <AuthSwitch mode={mode} />
        </form>
      )}
      {step === "email" && (
        <form action={request} className={styles.form}>
          {notice && (
            <p role="status" className={styles.notice}>
              <CircleCheck size={17} aria-hidden="true" />
              {notice}
            </p>
          )}
          <RequestFields mode={mode} vendorType={vendorType} role={role} />
          <div className={styles.fields}>
            {register && (
              <WorkspaceInput
                name="businessName"
                label="Business name"
                placeholder="e.g. Ada’s Kitchen"
                autoComplete="off"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                required
                maxLength={80}
                error={requestState.fieldErrors?.businessName}
              />
            )}
            <WorkspaceInput
              type="email"
              name="email"
              label="Work email address"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
              error={requestState.fieldErrors?.email}
            />
          </div>
          <PreviewNote>
            Use <strong>{PREVIEW_EMAIL}</strong> to continue.
          </PreviewNote>
          {requestState.error && (
            <p role="alert" className={styles.error}>
              {requestState.error}
            </p>
          )}
          <div className={styles.actions}>
            <Submit busy="Preparing code…">Continue with email</Submit>
            {register && (
              <Back onClick={() => setStep("role")} disabled={pending} />
            )}
          </div>
          <AuthSwitch mode={mode} />
        </form>
      )}
      {step === "verification" && challenge.challengeId && (
        <Verification
          key={challenge.challengeId}
          challengeId={challenge.challengeId}
          onFinish={onFinish}
          onBack={() => setStep("email")}
          resend={request}
          resendPending={pending}
          resendAt={requestState.resendAt ?? challenge.resendAt}
          resendError={requestState.error}
          requestFields={
            <RequestFields
              mode={mode}
              vendorType={vendorType}
              role={role}
              email={email}
              businessName={register ? businessName : undefined}
            />
          }
        />
      )}
    </AuthLayout>
  );
}

export function VendorWorkspacePicker({
  vendor,
}: {
  vendor: {
    businessName: string;
    email: string;
    vendorType: VendorType;
    workspaces: VendorWorkspace[];
    selectedWorkspaceId: string | null;
    preferredWorkspaceId: string | null;
    requestedRole: VendorRole | null;
    authPurpose: AuthMode;
  };
}) {
  const [selected, setSelected] = useState(
    vendor.selectedWorkspaceId ??
      vendor.preferredWorkspaceId ??
      vendor.workspaces[0]?.id ??
      "",
  );
  return (
    <AuthLayout
      step="workspace"
      mode={vendor.authPurpose}
      context={`${types[vendor.vendorType].singular} · Workspace`}
      title="Choose your workspace"
      description="Select the outlet you’re working from today."
    >
      <form action={openVendorWorkspace} className={styles.form}>
        <div className={styles.workspaceLegend}>
          <strong>
            {vendor.workspaces.some(
              (workspace) => workspace.businessName !== vendor.businessName,
            )
              ? "Your businesses"
              : vendor.businessName}
          </strong>
          <span>{vendor.workspaces.length} available</span>
        </div>
        <RadioGroup
          name="workspaceId"
          required
          value={selected}
          onValueChange={setSelected}
          aria-label="Choose your workspace"
          className={styles.choices}
        >
          {vendor.workspaces.map((workspace) => (
            <Choice
              key={workspace.id}
              value={workspace.id}
              label={`${workspace.businessName} · ${workspace.outletName}`}
              detail={`${roles[workspace.role].label} · ${workspace.role === "management" ? "Sales, orders, menu and team" : roles[workspace.role].detail}`}
              initials={workspace.outletName
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word[0])
                .join("")
                .toUpperCase()}
            />
          ))}
        </RadioGroup>
        {vendor.authPurpose === "register" &&
          vendor.requestedRole &&
          !vendor.preferredWorkspaceId && (
            <p className={styles.membership}>
              This account has no{" "}
              {roles[vendor.requestedRole].label.toLowerCase()} membership.
              Choose one of the available outlets above.
            </p>
          )}
        <div className={styles.actions}>
          <Submit disabled={!selected} busy="Opening workspace…">
            Open dashboard
          </Submit>
          <Link className={styles.textButton} href="/vendor/sign-up">
            Register a new business
          </Link>
        </div>
      </form>
      <form action={signOutVendor} className={styles.account}>
        <span>
          Signed in as <strong>{vendor.email}</strong>
        </span>
        <VendorSignOutButton />
      </form>
    </AuthLayout>
  );
}
