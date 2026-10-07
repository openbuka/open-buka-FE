"use client";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Download } from "lucide-react";
import { useApp } from "@/components/providers";
function download(data: Record<string, FormDataEntryValue>, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
export function JoinForm() {
  const params = useSearchParams();
  const types: Record<string, string> = {
    restaurant: "Restaurant",
    buka: "Buka",
    "home-kitchen": "Home kitchen",
    chef: "Chef",
    bakery: "Bakery",
    caterer: "Caterer",
    "food-truck": "Food truck",
    drinks: "Drinks",
  };
  return <JoinFields initialType={types[params.get("type") || ""] || ""} />;
}
function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}
function JoinFields({ initialType }: { initialType: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<Record<string, FormDataEntryValue> | null>(
    null,
  );
  const [step, setStep] = useState(1);
  const [lastDraft, setLastDraft] = useState<
    Record<string, FormDataEntryValue>
  >({});
  if (draft)
    return (
      <div className="form-success">
        <CheckCircle2 size={46} />
        <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
        <h2 tabIndex={-1} ref={focusHeading}>
          A good start for {String(draft.businessName)}.
        </h2>
        <p>
          Your application preview is ready. Download a copy to keep it. This
          demo hasn’t sent your details to OpenBuka or created a business
          account.
        </p>
        <div className="button-row">
          <button
            className="button"
            onClick={() =>
              download(draft, "openbuka-business-application.json")
            }
          >
            <Download size={17} />
            Download application
          </button>
          <button
            className="text-link"
            onClick={() => {
              setDraft(null);
              setStep(1);
            }}
          >
            Edit application
          </button>
        </div>
      </div>
    );
  return (
    <form
      ref={formRef}
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (step === 1) {
          setStep(2);
          requestAnimationFrame(() =>
            formRef.current
              ?.querySelector<HTMLInputElement>('[name="ownerName"]')
              ?.focus(),
          );
          return;
        }
        const values = Object.fromEntries(
          new FormData(e.currentTarget).entries(),
        );
        setDraft(values);
        setLastDraft(values);
      }}
    >
      <p className="eyebrow">
        STEP {step} OF 2 · {step === 1 ? "YOUR KITCHEN" : "A LITTLE ABOUT YOU"}
      </p>
      <div hidden={step !== 1}>
        <div className="stack-form">
          <label>
            Business name
            <input
              name="businessName"
              defaultValue={String(lastDraft.businessName || "")}
              placeholder="The name people will remember"
              required={step === 1}
              autoComplete="organization"
            />
          </label>
          <div className="form-row">
            <label>
              What kind of business?
              <select
                name="businessType"
                required={step === 1}
                defaultValue={String(lastDraft.businessType || initialType)}
              >
                <option value="" disabled>
                  Select a type
                </option>
                {[
                  "Restaurant",
                  "Buka",
                  "Home kitchen",
                  "Chef",
                  "Bakery",
                  "Caterer",
                  "Food truck",
                  "Drinks",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              City
              <select
                name="city"
                defaultValue={String(lastDraft.city || "Abuja")}
                required={step === 1}
              >
                <option>Abuja</option>
                <option>Lagos</option>
                <option>Another Nigerian city</option>
              </select>
            </label>
          </div>
          <label>
            Neighbourhood
            <input
              required={step === 1}
              name="neighbourhood"
              defaultValue={String(lastDraft.neighbourhood || "")}
              placeholder="e.g. Wuse 2"
            />
          </label>
          <label>
            What makes your food special?
            <textarea
              name="description"
              defaultValue={String(lastDraft.description || "")}
              required={step === 1}
              minLength={15}
              placeholder="Tell us about your food and the people behind it."
            />
          </label>
          <button type="submit" className="button full">
            Continue
            <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
      <div hidden={step !== 2}>
        <div className="stack-form">
          <label>
            Your name
            <input
              name="ownerName"
              defaultValue={String(lastDraft.ownerName || "")}
              autoComplete="name"
              required={step === 2}
              placeholder="First and last name"
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              defaultValue={String(lastDraft.email || "")}
              type="email"
              autoComplete="email"
              required={step === 2}
              placeholder="you@yourkitchen.com"
            />
          </label>
          <label>
            Phone number
            <input
              name="phone"
              defaultValue={String(lastDraft.phone || "")}
              type="tel"
              autoComplete="tel"
              required={step === 2}
              pattern="[0-9+ ]{7,20}"
              placeholder="0801 234 5678"
            />
          </label>
          <label className="checkbox-label">
            <input
              required={step === 2}
              type="checkbox"
              name="acknowledgement"
            />
            I understand this is an application preview. My details will only be
            included in the copy I download.
          </label>
          <button type="submit" className="button full">
            Create my application preview
            <ArrowUpRight size={17} />
          </button>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setStep(1);
              requestAnimationFrame(() =>
                formRef.current
                  ?.querySelector<HTMLInputElement>('[name="businessName"]')
                  ?.focus(),
              );
            }}
          >
            Back to your kitchen
          </button>
        </div>
      </div>
    </form>
  );
}
export function ContactForm() {
  const [draft, setDraft] = useState<Record<string, FormDataEntryValue> | null>(
    null,
  );
  return draft ? (
    <div className="form-success">
      <CheckCircle2 size={42} />
      <h2 tabIndex={-1} ref={focusHeading}>
        Your message is ready.
      </h2>
      <p>
        The preview has no connected support inbox. Download your message to
        keep it; nothing has been sent.
      </p>
      <button
        className="button"
        onClick={() => download(draft, "openbuka-message.json")}
      >
        <Download size={17} />
        Download message
      </button>
      <button
        className="text-link"
        style={{ display: "flex", marginTop: 20 }}
        onClick={() => setDraft(null)}
      >
        Write another message
      </button>
    </div>
  ) : (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        setDraft(Object.fromEntries(new FormData(e.currentTarget).entries()));
      }}
    >
      <label>
        Your name
        <input
          name="name"
          autoComplete="name"
          required
          placeholder="What should we call you?"
        />
      </label>
      <label>
        Email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </label>
      <label>
        What’s on your mind?
        <select name="topic">
          <option>Discovering food</option>
          <option>Joining as a business</option>
          <option>Partnerships</option>
          <option>Careers</option>
          <option>Something else</option>
        </select>
      </label>
      <label>
        Your message
        <textarea
          name="message"
          required
          minLength={10}
          placeholder="We’re listening."
        />
      </label>
      <p className="subtle-note">
        This preview prepares a downloadable message. It does not send an email.
      </p>
      <button type="submit" className="button full">
        Prepare my message
        <ArrowUpRight size={18} />
      </button>
    </form>
  );
}
export function SignInForm() {
  const [name, setName] = useState("");
  const [done, setDone] = useState(false);
  if (done)
    return (
      <div className="form-success">
        <CheckCircle2 size={42} />
        <h2 tabIndex={-1} ref={focusHeading}>
          Make yourself at home, {name.trim()}.
        </h2>
        <p>
          You’re exploring as a demo guest. Your saved places and food bag stay
          in this browser; no account has been created.
        </p>
        <Link href="/saved" className="button">
          Explore your saved places
          <ArrowUpRight size={17} />
        </Link>
      </div>
    );
  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
      }}
    >
      <label>
        What should we call you?
        <input
          required
          maxLength={40}
          autoComplete="given-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your first name"
        />
      </label>
      <p className="subtle-note">
        Account sign-in will be available when OpenBuka launches. You can
        explore this preview as a guest.
      </p>
      <button className="button" type="submit">
        Continue as a demo guest
        <ArrowUpRight size={17} />
      </button>
    </form>
  );
}
export function StorageControls() {
  const { clearStoredItems, notify } = useApp();
  return (
    <button
      className="button button-secondary"
      onClick={() => {
        clearStoredItems();
        notify("Your saved places and bag have been cleared.");
      }}
    >
      Clear my saved places and bag
    </button>
  );
}
